// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

// Friends on the device: the invite handshake, reading friends' statuses and
// publishing this person's own, on top of a FriendsApi (lib/client/friends-api.ts).
// The keys and the message shapes are in lib/friends/*.
//
// Order matters wherever a crash or a lost answer could lose a key: the friend
// book is saved before any box that depends on it is written, and a box is
// deleted only after the book no longer needs it. Removing a friend or turning
// Friends off changes the book first; every refresh reads the book from the
// host; every publish reads it again afterwards and repairs "ended" for a
// friend removed meanwhile (publishStatus), so a device with an old copy does
// not leave a "sharing" over an "ended".
//
//   Inviter                                   Joiner
//   1. book += invite (S, key pair A);
//      write invite box (name, the public
//      halves of A and M)
//                                             2. read invite box (shows the name)
//                                             3. make key pair B and an ML-KEM
//                                                ciphertext C for M; K = HKDF(S ‖
//                                                ECDH(B, A) ‖ KEM(M, C)); book +=
//                                                friend (waiting, K, S, C, B's public
//                                                half); write handshake box (name, C,
//                                                B's public half); publish
//   4. refresh: handshake found → K the same way;
//      book += friend (active), invite (and A)
//      dropped; delete the invite box; publish
//                                             5. refresh: inviter's status found →
//                                                friend active

import type { Diary } from "@/lib/diary";
import type { FriendsApi, SealedBook } from "@/lib/client/friends-api";
import type { Wallet } from "@/lib/crypto/wallet";
import {
  addFriend,
  addInvite,
  FriendBookFullError,
  newFriendBook,
  parseFriendBook,
  publishesTo,
  removeFriend,
  removeInvite,
  sharesWith,
  updateFriend,
  type Friend,
  type FriendBook,
  type PendingInvite,
} from "@/lib/friends/book";
import {
  BadExchangeKeyError,
  exchangeSecret,
  fromBase64Url,
  handshakeAddress,
  handshakeLocation,
  hybridFingerprint,
  hybridPairKey,
  inviteAddress,
  inviteLocation,
  isHybridFingerprint,
  keyFingerprint,
  newExchangeKeys,
  openBook,
  openBox,
  otherRole,
  pairKey,
  randomSecret,
  sealBook,
  sealBox,
  statusAddress,
  toBase64Url,
  type Sealed,
} from "@/lib/friends/crypto";
import type { ParsedInvite } from "@/lib/friends/invite";
import { BOX_TTL_DAYS, MAX_BOX_READ } from "@/lib/friends/limits";
import {
  buildStatus,
  endedStatus,
  MESSAGE_VERSION,
  parseHandshakeMessage,
  parseInviteMessage,
  parseStatusMessage,
  type HandshakeMessage,
  type InviteMessage,
  type StatusMessage,
} from "@/lib/friends/payload";
import { daysBetween } from "@/lib/forecast/math";

/**
 * Who is acting: the host calls, the account they name, the key that seals the
 * book, and the one each invite's ML-KEM key comes from.
 */
export type FriendsSession = { api: FriendsApi; account: string; friendsKey: Uint8Array; kemKey: Uint8Array };

/** The Friends session of an open wallet. */
export function friendsSessionFor(
  wallet: Pick<Wallet, "pubkeyHash" | "friendsKey" | "friendsKemKey">,
  api: FriendsApi,
): FriendsSession {
  return { api, account: wallet.pubkeyHash, friendsKey: wallet.friendsKey, kemKey: wallet.friendsKemKey };
}

/**
 * The ML-KEM code, loaded the first time an invite needs it. A failed load
 * fails the action (it can be tried again): never fall back to an exchange
 * without ML-KEM, nor read an answer as missing.
 */
const loadKem = () => import("@/lib/friends/kem");

export type BookState = { book: FriendBook; version: number };

/**
 * A joiner gives up on an answer the inviter never completed after the
 * invite's life plus the handshake box's: it stops writing the handshake again.
 */
const WAITING_DAYS = BOX_TTL_DAYS.invite + BOX_TTL_DAYS.handshake;

/** The invite was revoked, expired, or already used by someone else. */
export class InviteNotFoundError extends Error {
  constructor() {
    super("This invite cannot be used");
    this.name = "InviteNotFoundError";
  }
}

/** Someone else answered this invite first. */
export class InviteUsedError extends Error {
  constructor() {
    super("This invite was already used");
    this.name = "InviteUsedError";
  }
}

/** The invite is this person's own. */
export class OwnInviteError extends Error {
  constructor() {
    super("This is your own invite");
    this.name = "OwnInviteError";
  }
}

/** Friends was turned off (on another device) while this one was changing the book. */
export class FriendsOffError extends Error {
  constructor() {
    super("Friends is off for this account");
    this.name = "FriendsOffError";
  }
}

class BookConflictError extends Error {
  constructor() {
    super("The friend book kept changing");
    this.name = "BookConflictError";
  }
}

const SAVE_ATTEMPTS = 4;

function secretBytes(text: string): Uint8Array {
  const bytes = fromBase64Url(text);
  if (!bytes) throw new Error("Damaged friend book");
  return bytes;
}

async function openStored(session: FriendsSession, stored: SealedBook): Promise<BookState> {
  const value = await openBook(session.friendsKey, stored);
  return { book: parseFriendBook(value), version: stored.version };
}

/** The account's friend book, or null when Friends is off. NewerFriendBookError for a newer format. */
export async function loadBook(session: FriendsSession): Promise<BookState | null> {
  const stored = await session.api.getBook(session.account);
  return stored ? openStored(session, stored) : null;
}

/**
 * Applies `change` to the book and saves it. When another device saved first,
 * applies the same change to the book that won and tries again. Returns the
 * state unchanged (no request) when the change changes nothing.
 */
export async function updateBook(
  session: FriendsSession,
  state: BookState,
  change: (book: FriendBook) => FriendBook,
): Promise<BookState> {
  let current: BookState | null = state;
  for (let attempt = 0; attempt < SAVE_ATTEMPTS; attempt += 1) {
    if (!current) throw new FriendsOffError();
    const next = change(current.book);
    if (JSON.stringify(next) === JSON.stringify(current.book)) return current;
    const sealed = await sealBook(session.friendsKey, next);
    const result = await session.api.putBook(sealed, current.version, session.account);
    if (result.ok) return { book: next, version: result.version };
    current = result.current ? await openStored(session, result.current) : null;
  }
  throw new BookConflictError();
}

/** Turns Friends on: creates the book, or returns the one another device created. */
export async function enableFriends(session: FriendsSession, name: string): Promise<BookState> {
  const existing = await loadBook(session);
  if (existing) return existing;
  const book = newFriendBook(name);
  const result = await session.api.putBook(await sealBook(session.friendsKey, book), 0, session.account);
  if (result.ok) return { book, version: result.version };
  if (result.current) return openStored(session, result.current);
  throw new BookConflictError();
}

/** The invite box's address and delete token, from the invite entry (its private key). */
function inviteBoxOf(invite: Pick<PendingInvite, "secret" | "key">) {
  const address = inviteAddress(secretBytes(invite.secret), invite.key);
  return { id: address.id, token: address.token, key: address.key };
}

/**
 * The invite box: dated with the invite's creation day, so the joiner can
 * refuse it after 7 days. The ML-KEM key always goes in, also for a `v1` link
 * (whose joiner ignores it): an older build may have dropped `fp` from an
 * invite whose `v2` link was already sent.
 */
async function writeInviteBox(session: FriendsSession, invite: PendingInvite, book: FriendBook) {
  const address = inviteBoxOf(invite);
  const message: InviteMessage = {
    t: "invite",
    v: MESSAGE_VERSION,
    selfId: book.selfId,
    name: book.name,
    at: invite.createdAt,
    pub: invite.pub,
    kem: (await loadKem()).inviteKemKeys(session.kemKey, secretBytes(invite.secret)).publicKey,
  };
  await session.api.putBox(
    { id: address.id, token: address.token, kind: "invite", ...(await sealBox(address.key, message)) },
    session.account,
  );
}

/**
 * A new invite: saved in the book first, then its box. Returns the secret and
 * the fingerprint of its public keys, both of which go in the link.
 */
export async function createInvite(
  session: FriendsSession,
  state: BookState,
  today: string,
): Promise<{ state: BookState; secret: Uint8Array; fingerprint: string }> {
  const secret = randomSecret();
  const keys = await newExchangeKeys();
  const kem = (await loadKem()).inviteKemKeys(session.kemKey, secret);
  const fingerprint = hybridFingerprint(keys.publicKey, kem.publicKey);
  const encoded = toBase64Url(secret);
  const next = await updateBook(session, state, (book) =>
    addInvite(book, { secret: encoded, key: keys.privateKey, pub: keys.publicKey, fp: fingerprint }, today),
  );
  const invite = next.book.invites.find((pending) => pending.secret === encoded);
  if (!invite) throw new Error("Invite not saved");
  await writeInviteBox(session, invite, next.book);
  return { state: next, secret, fingerprint };
}

/** The link fingerprint of a pending invite, to show its link again. */
export function inviteFingerprint(invite: PendingInvite): string {
  return invite.fp ?? keyFingerprint(invite.pub);
}

/**
 * Stops an invite nobody has answered: out of the book first (so no device
 * writes its box again), then its box.
 */
export async function revokeInvite(session: FriendsSession, state: BookState, secret: string): Promise<BookState> {
  const invite = state.book.invites.find((pending) => pending.secret === secret);
  const next = await updateBook(session, state, (book) => removeInvite(book, secret));
  if (invite) {
    const box = inviteBoxOf(invite);
    await bestEffort(() => session.api.deleteBoxes([{ id: box.id, token: box.token }], session.account));
  }
  return next;
}

/**
 * Whether the invite box holds the public keys the link vouches for. A link
 * with ML-KEM needs both; the box cannot leave the ML-KEM one out.
 */
function matchesLink(message: InviteMessage, fingerprint: string): boolean {
  if (!isHybridFingerprint(fingerprint)) return keyFingerprint(message.pub) === fingerprint;
  return message.kem !== undefined && hybridFingerprint(message.pub, message.kem) === fingerprint;
}

/**
 * Who sent an invite, before accepting it. Refused when the box's public keys
 * do not match the link's fingerprint (someone else wrote it), or when the
 * invite is 7 days old or more. With a `v1` link the ML-KEM key is left out of
 * the answer: the link does not vouch for it.
 */
export async function readInvite(
  session: FriendsSession,
  state: BookState | null,
  link: ParsedInvite,
  today: string,
): Promise<InviteMessage> {
  const encoded = toBase64Url(link.secret);
  if (state?.book.invites.some((invite) => invite.secret === encoded)) throw new OwnInviteError();
  const location = inviteLocation(link.secret);
  const sealed = (await session.api.readBoxes([location.id], session.account))[location.id];
  if (!sealed) throw new InviteNotFoundError();
  const message = parseInviteMessage(await openBox(location.key, sealed).catch(() => null));
  if (!message || !matchesLink(message, link.fingerprint)) throw new InviteNotFoundError();
  if (daysBetween(message.at, today) >= BOX_TTL_DAYS.invite) throw new InviteNotFoundError();
  if (state && message.selfId === state.book.selfId) throw new OwnInviteError();
  if (!isHybridFingerprint(link.fingerprint)) delete message.kem;
  return message;
}

/** The handshake box for the joiner entry `friend` (it holds K and, while waiting, S and its public key). */
async function writeHandshake(
  session: FriendsSession,
  friend: Pick<Friend, "key" | "handshake" | "since">,
  book: FriendBook,
): Promise<"written" | "conflict"> {
  if (!friend.handshake) throw new Error("No handshake to write");
  // Dated the day the friend accepted, also when written again later: the
  // inviter judges the answer by it (in time if within the invite's 7 days).
  const today = friend.since;
  const address = handshakeAddress(secretBytes(friend.handshake.secret), secretBytes(friend.key));
  const { pub, kem } = friend.handshake;
  const base = { v: MESSAGE_VERSION, selfId: book.selfId, name: book.name, at: today, pub };
  const message: HandshakeMessage = kem ? { t: "handshake-pq", ...base, kem } : { t: "handshake", ...base };
  return session.api.putBox(
    { id: address.id, token: address.token, kind: "handshake", ...(await sealBox(address.key, message)) },
    session.account,
  );
}

/** The joiner's K for an invite, and what its handshake box must carry for the inviter to reach the same one. */
async function answerInvite(
  secret: Uint8Array,
  invite: InviteMessage,
): Promise<{ key: string; handshake: NonNullable<Friend["handshake"]> }> {
  const keys = await newExchangeKeys();
  const ecdh = await exchangeSecret(keys.privateKey, invite.pub);
  const handshake = { secret: toBase64Url(secret), pub: keys.publicKey };
  if (!invite.kem) return { key: toBase64Url(pairKey(secret, ecdh)), handshake };
  const { ciphertext, shared } = (await loadKem()).encapsulate(invite.kem);
  const pair = hybridPairKey(secret, ecdh, shared, {
    invitePub: invite.pub,
    inviteKem: invite.kem,
    joinerPub: keys.publicKey,
    kemCiphertext: ciphertext,
  });
  return { key: toBase64Url(pair), handshake: { ...handshake, kem: ciphertext } };
}

/**
 * The inviter's K for an answer, null when the answer cannot be used (its
 * public key is not one), or "later" when the ML-KEM code did not load.
 *
 * An answer without ML-KEM is good for any invite. It is what a friend sends
 * who was given the invite's `v1` link, which the inviter's other device shows
 * while it runs an older build. Only someone holding S can write an answer, and
 * whoever answers first is the friend, so it opens nothing to anyone else.
 */
async function completeInvite(
  session: FriendsSession,
  invite: PendingInvite,
  message: HandshakeMessage,
): Promise<string | "later" | null> {
  const secret = secretBytes(invite.secret);
  const ecdh = await exchangeSecret(invite.key, message.pub).catch(() => null);
  if (!ecdh) return null;
  if (!message.kem) return toBase64Url(pairKey(secret, ecdh));
  const kem = await loadKem().catch(() => null);
  if (!kem) return "later";
  const keys = kem.inviteKemKeys(session.kemKey, secret);
  const pair = hybridPairKey(secret, ecdh, kem.decapsulate(message.kem, keys.secretKey), {
    invitePub: invite.pub,
    inviteKem: keys.publicKey,
    joinerPub: message.pub,
    kemCiphertext: message.kem,
  });
  return toBase64Url(pair);
}

/**
 * Accepts an invite: makes this device's half of the exchange, derives K,
 * saves the friend (waiting, with K, S and what the handshake box carries)
 * first, then writes the handshake box. The private half is used once and
 * dropped: K is all the friendship needs.
 * Accepting the same invite again resumes with the saved entry, so a retry
 * after a lost answer is never "already used".
 */
export async function acceptInvite(
  session: FriendsSession,
  state: BookState,
  secret: Uint8Array,
  invite: InviteMessage,
  today: string,
): Promise<BookState> {
  const encoded = toBase64Url(secret);
  if (state.book.invites.some((pending) => pending.secret === encoded) || invite.selfId === state.book.selfId) {
    throw new OwnInviteError();
  }
  let next = state;
  let entry = state.book.friends.find((friend) => friend.handshake?.secret === encoded);
  if (!entry) {
    const { key, handshake } = await answerInvite(secret, invite).catch((error) => {
      // A public key that is not one (not on the curve): the invite cannot be used.
      if (error instanceof BadExchangeKeyError) throw new InviteNotFoundError();
      throw error;
    });
    next = await updateBook(session, state, (book) =>
      addFriend(book, {
        selfId: invite.selfId,
        name: invite.name,
        key,
        role: "joiner",
        state: "waiting",
        since: today,
        handshake,
      }),
    );
    entry = next.book.friends.find((friend) => friend.key === key);
    if (!entry) throw new Error("Friend not saved");
  }
  const key = entry.key;
  if ((await writeHandshake(session, entry, next.book)) === "conflict") {
    await updateBook(session, next, (book) => ({ ...book, friends: book.friends.filter((friend) => friend.key !== key) }));
    throw new InviteUsedError();
  }
  return next;
}

/** One friend as the Friends screen shows it: their entry and their latest status. */
export type FriendCard = { friend: Friend; status: StatusMessage | null };

async function readAll(session: FriendsSession, ids: string[]): Promise<Record<string, Sealed>> {
  const found: Record<string, Sealed> = {};
  for (let start = 0; start < ids.length; start += MAX_BOX_READ) {
    Object.assign(found, await session.api.readBoxes(ids.slice(start, start + MAX_BOX_READ), session.account));
  }
  return found;
}

async function openOrNull<T>(key: Uint8Array, sealed: Sealed | undefined, parse: (value: unknown) => T | null): Promise<T | null> {
  if (!sealed) return null;
  return parse(await openBox(key, sealed).catch(() => null));
}

async function bestEffort(work: () => Promise<unknown>): Promise<void> {
  await work().catch(() => undefined);
}

/**
 * Reads every friend's status, completes invites someone answered, and tidies
 * the book (names, waiting friends who became active, expired invites,
 * duplicates). Saves the book only when something changed.
 */
export async function refreshFriends(
  session: FriendsSession,
  _known: BookState | null,
  today: string,
): Promise<{ state: BookState; cards: FriendCard[] }> {
  // Always from the host's book, never the caller's copy: another device may
  // have revoked an invite, removed a friend, or turned Friends off and on
  // (a new book starts at version 1 again). FriendsOffError if it is gone.
  const state = await loadBook(session);
  if (!state) throw new FriendsOffError();
  const invites = state.book.invites.map((invite) => {
    const secret = secretBytes(invite.secret);
    return { invite, handshake: handshakeLocation(secret), box: inviteBoxOf(invite) };
  });
  const friends = state.book.friends.map((friend) => {
    const pair = secretBytes(friend.key);
    const waiting = friend.state === "waiting" && friend.handshake ? friend.handshake : null;
    return {
      friend,
      theirs: statusAddress(pair, otherRole(friend.role)),
      handshakeId: waiting ? handshakeLocation(secretBytes(waiting.secret)).id : null,
    };
  });
  const boxes = await readAll(session, [
    ...invites.flatMap((item) => [item.handshake.id, item.box.id]),
    ...friends.flatMap((item) => (item.handshakeId ? [item.theirs.id, item.handshakeId] : [item.theirs.id])),
  ]);

  const answered: { secret: string; pair: string; message: HandshakeMessage }[] = [];
  // Answers written after the invite's 7 days: refused, and the joiner is told.
  const tooLate: { secret: string; pair: string }[] = [];
  const expired: string[] = [];
  const missingInviteBoxes: PendingInvite[] = [];
  for (const item of invites) {
    // The answer counts by when the joiner wrote it, not when this device sees
    // it: an inviter who opens Ciclo on day 9 still completes a day-2 answer.
    const message = await openOrNull(item.handshake.key, boxes[item.handshake.id], parseHandshakeMessage);
    const pair = message ? await completeInvite(session, item.invite, message) : null;
    // Neither answered nor expired: the friends below still load, and the next
    // refresh (or the page reloaded) completes it.
    if (pair === "later") continue;
    if (message && pair) {
      // One day of slack for time zones between the two devices.
      if (daysBetween(item.invite.createdAt, message.at) <= BOX_TTL_DAYS.invite) {
        answered.push({ secret: item.invite.secret, pair, message });
      } else {
        tooLate.push({ secret: item.invite.secret, pair });
      }
    } else if (daysBetween(item.invite.createdAt, today) >= BOX_TTL_DAYS.invite) {
      expired.push(item.invite.secret);
    } else if (!boxes[item.handshake.id]) {
      // Gone, or written again by an older build without the ML-KEM key, which a `v2` link needs.
      const box = await openOrNull(item.box.key, boxes[item.box.id], parseInviteMessage);
      if (!boxes[item.box.id] || (box && !box.kem)) missingInviteBoxes.push(item.invite);
    }
  }

  const statuses = new Map<string, StatusMessage>();
  const lostHandshakes: Friend[] = [];
  for (const item of friends) {
    const status = await openOrNull(item.theirs.key, boxes[item.theirs.id], parseStatusMessage);
    // The friend's id is pinned when the friendship starts (invite or
    // handshake): a status naming another person is not theirs to send.
    if (status && (!item.friend.selfId || status.selfId === item.friend.selfId)) statuses.set(item.friend.key, status);
    else if (!status && item.handshakeId && !boxes[item.handshakeId]) lostHandshakes.push(item.friend);
  }

  const change = (book: FriendBook): FriendBook => {
    let next = book;
    for (const { secret, pair, message } of answered) {
      if (!next.invites.some((invite) => invite.secret === secret)) continue;
      if (message.selfId === next.selfId) {
        next = removeInvite(next, secret);
        continue;
      }
      try {
        next = addFriend(
          next,
          { selfId: message.selfId, name: message.name, key: pair, role: "inviter", state: "active", since: today },
          secret,
        );
      } catch (error) {
        if (!(error instanceof FriendBookFullError)) throw error;
        next = removeInvite(next, secret);
      }
    }
    for (const secret of [...expired, ...tooLate.map((late) => late.secret)]) next = removeInvite(next, secret);
    for (const friend of next.friends) {
      const status = statuses.get(friend.key);
      if (friend.state === "waiting" && !status && daysBetween(friend.since, today) > WAITING_DAYS) {
        // The inviter never completed it: stop writing the handshake again.
        next = updateFriend(next, friend.id, { state: "ended", handshake: undefined });
        continue;
      }
      if (!status || friend.state === "ended") continue;
      const update: Parameters<typeof updateFriend>[2] = {};
      if (!friend.selfId) update.selfId = status.selfId;
      if (status.state === "ended") {
        // Kept in the book so the card still says so once their box expires.
        update.state = "ended";
        update.handshake = undefined;
      } else {
        if (status.name && status.name !== friend.name) update.name = status.name;
        if (friend.state === "waiting") {
          update.state = "active";
          update.handshake = undefined;
        }
      }
      if (Object.keys(update).length > 0) next = updateFriend(next, friend.id, update);
    }
    // Two entries for one person (both invited each other) both stay: the
    // person can remove one. Merging on an id the other side declares would
    // let anyone claiming a friend's id end that friendship.
    return next;
  };
  const saved = await updateBook(session, state, change);

  // The book no longer needs these; losing any of the calls below loses nothing.
  const gone = state.book.invites.filter(
    (invite) =>
      [...answered.map(({ secret }) => secret), ...expired, ...tooLate.map((late) => late.secret)].includes(invite.secret) &&
      !saved.book.invites.some((kept) => kept.secret === invite.secret),
  );
  await bestEffort(() =>
    session.api.deleteBoxes(
      gone.map((invite) => {
        const box = inviteBoxOf(invite);
        return { id: box.id, token: box.token };
      }),
      session.account,
    ),
  );
  // A late answer: the joiner's device is told it ended, so it stops waiting.
  for (const late of tooLate) {
    await bestEffort(() => tellEnded(session, saved.book, { key: late.pair, role: "inviter" }, today));
  }
  if (missingInviteBoxes.length > 0) {
    // Read the book again right before writing: an invite revoked on another
    // device since this refresh started stays revoked.
    const current = await loadBook(session).catch(() => null);
    for (const invite of missingInviteBoxes) {
      if (!current?.book.invites.some((pending) => pending.secret === invite.secret)) continue;
      await bestEffort(() => writeInviteBox(session, invite, saved.book));
    }
  }
  for (const friend of lostHandshakes) {
    const current = saved.book.friends.find((entry) => entry.key === friend.key);
    if (!current?.handshake || current.state !== "waiting") continue;
    await bestEffort(() => writeHandshake(session, current, saved.book));
  }

  return {
    state: saved,
    cards: saved.book.friends.map((friend) => ({ friend, status: statuses.get(friend.key) ?? null })),
  };
}

/** The messages publishStatus would write, as one string: publish again only when it changes. */
export function statusFingerprint(book: FriendBook, diary: Diary, today: string): string {
  return JSON.stringify(
    book.friends.filter(publishesTo).map((friend) => [friend.key, statusFor(book, friend, diary, today)]),
  );
}

function statusFor(book: FriendBook, friend: Friend, diary: Diary, today: string): StatusMessage {
  return buildStatus(diary, today, {
    selfId: book.selfId,
    name: book.name,
    show: book.show,
    note: book.note,
    paused: !sharesWith(book, friend),
    pregnancy: book.pregnancy,
  });
}

/**
 * Writes this person's status to each friend (or the ones in `only`), then
 * reads the book again: a friend removed (or Friends turned off) on another
 * device while these writes were on their way gets "ended" again, with the key
 * still in memory. The removing device saves the book before it writes
 * "ended", so a late write here is always followed by this repair.
 */
export async function publishStatus(
  session: FriendsSession,
  book: FriendBook,
  diary: Diary,
  today: string,
  only?: string[],
): Promise<void> {
  const written: Friend[] = [];
  for (const friend of book.friends) {
    if (only && !only.includes(friend.id)) continue;
    if (!publishesTo(friend)) continue;
    const mine = statusAddress(secretBytes(friend.key), friend.role);
    const sealed = await sealBox(mine.key, statusFor(book, friend, diary, today));
    await session.api.putBox({ id: mine.id, token: mine.token, kind: "status", ...sealed }, session.account);
    written.push(friend);
  }
  if (written.length === 0) return;
  const after = await loadBook(session);
  for (const friend of written) {
    const still = after?.book.friends.find((entry) => entry.key === friend.key);
    if (still && publishesTo(still)) continue;
    await bestEffort(() => tellEnded(session, book, friend, today));
  }
}

/**
 * Publishes from the book as the host has it now, never from a copy another
 * device may have changed since (a friend removed or paused there, Friends
 * turned off). Returns that book, or null when Friends is off (nothing written).
 */
export async function publishFromLatest(
  session: FriendsSession,
  diary: Diary,
  today: string,
  only?: string[],
): Promise<BookState | null> {
  const latest = await loadBook(session);
  if (!latest) return null;
  await publishStatus(session, latest.book, diary, today, only);
  return latest;
}

async function tellEnded(
  session: FriendsSession,
  book: FriendBook,
  friend: Pick<Friend, "key" | "role">,
  today: string,
) {
  const mine = statusAddress(secretBytes(friend.key), friend.role);
  const sealed = await sealBox(mine.key, endedStatus(book.selfId, today));
  await session.api.putBox({ id: mine.id, token: mine.token, kind: "status", ...sealed }, session.account);
}

/**
 * Removes a friend: drops them from the book first (so no device that reloads
 * the book publishes to them again), then tells their device (best effort; if
 * that is lost, their card goes to "no recent update" and the box expires).
 */
export async function removeFriendAndTell(
  session: FriendsSession,
  state: BookState,
  friendId: string,
  today: string,
): Promise<BookState> {
  const friend = state.book.friends.find((entry) => entry.id === friendId);
  if (!friend) return state;
  const next = await updateBook(session, state, (book) => removeFriend(book, friendId));
  if (publishesTo(friend)) await bestEffort(() => tellEnded(session, next.book, friend, today));
  return next;
}

/**
 * Before the account is deleted (or moved to the device): turns Friends off if
 * it is on. Best effort for the caller; a book this build cannot read is left
 * to the account's cascade.
 */
export async function leaveFriends(session: FriendsSession, today: string): Promise<void> {
  const state = await loadBook(session);
  if (state) await turnOffFriends(session, state, today);
}

/**
 * Turns Friends off: reads the host's book (so friends and invites added on
 * another device are not missed; the caller's copy only if that read fails),
 * deletes it (must succeed; from then on no device that reloads it publishes
 * anything), then tells every friend it ended and deletes pending invites,
 * with the keys still in memory (best effort: what is missed nobody can read,
 * and expires). Also run before the account is deleted.
 */
export async function turnOffFriends(session: FriendsSession, known: BookState, today: string): Promise<void> {
  const latest = await loadBook(session).catch(() => null);
  const book = latest?.book ?? known.book;
  await session.api.deleteBook(session.account);
  // Friends in either copy: one added after the caller's copy, or removed after it, both hear.
  const friends = [...book.friends, ...known.book.friends.filter((old) => !book.friends.some((f) => f.key === old.key))];
  for (const friend of friends) {
    if (publishesTo(friend)) await bestEffort(() => tellEnded(session, book, friend, today));
  }
  const invites = [...book.invites, ...known.book.invites.filter((old) => !book.invites.some((i) => i.secret === old.secret))];
  await bestEffort(() =>
    session.api.deleteBoxes(
      invites.map((invite) => {
        const box = inviteBoxOf(invite);
        return { id: box.id, token: box.token };
      }),
      session.account,
    ),
  );
}
