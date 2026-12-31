// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// POST /api/recovery/register with the database stubbed: an address another
// account holds must get the same answer, the same limits and the same writes
// as a new one. Only the mail differs, and nobody can see that.
const state = vi.hoisted(() => ({
  action: "start-pending" as "start-pending" | "reject-taken" | "update-wrap",
  buckets: [] as string[][],
  pending: [] as { accountId: string; lookup: string; kit: unknown; code: string }[],
  mails: [] as { to: string; code: string }[],
  mailError: null as Error | null,
  failuresCounted: 0,
  countError: null as Error | null,
}));

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => unknown) => void task(),
}));
vi.mock("@/lib/db", () => ({ getDb: () => ({}) }));
vi.mock("@/lib/server/account", () => ({
  requireAccount: async () => ({ error: null, account: { id: "attacker-account" } }),
}));
vi.mock("@/lib/server/mailbox", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/mailbox")>()),
  MAILBOX_PENDING_MIN_RESPONSE_MS: 0,
}));
vi.mock("@/lib/server/mailbox-store", () => ({
  findRegisterAction: async () => ({ action: state.action, verifiedAt: null }),
  startPendingMailbox: async (_db: unknown, args: (typeof state.pending)[number]) => {
    state.pending.push(args);
  },
}));
vi.mock("@/lib/server/rate-limit", () => ({
  GLOBAL_KEY: "global",
  limitKey: (kind: string) => `${kind}-key`,
  sourceKey: () => "ip-key",
  takeRateLimits: async (_db: unknown, hits: { bucket: string }[]) => {
    state.buckets.push(hits.map((hit) => hit.bucket));
    return true;
  },
  tooManyRequests: () => new Response(null, { status: 429 }),
}));
vi.mock("@/lib/server/mail", () => ({
  mailTransportConfigured: () => true,
  sendMailboxCode: async (to: string, code: string) => {
    if (state.mailError) throw state.mailError;
    state.mails.push({ to, code });
  },
}));
vi.mock("@/lib/server/mail-failures", () => ({
  countMailFailure: async (...args: unknown[]) => {
    // The database only: no address, code or account reaches the count.
    expect(args).toEqual([{}]);
    if (state.countError) throw state.countError;
    state.failuresCounted += 1;
  },
}));

const { POST } = await import("@/app/api/recovery/register/route");

const kit = {
  wrappedSecret: "d3JhcHBlZA==",
  wrapNonce: "bm9uY2U=",
  wrapSalt: "c2FsdA==",
  wrapParams: { kdf: "pbkdf2-sha256", iterations: 600_000, hash: "SHA-256" },
};

// The code is random on every call; everything else must match.
function withoutCode(entry: (typeof state.pending)[number]) {
  return { accountId: entry.accountId, lookup: entry.lookup, kit: entry.kit };
}

async function register(email: string) {
  const response = await POST(
    new Request("http://localhost/api/recovery/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, locale: "en", ...kit }),
    }),
  );
  return { status: response.status, body: await response.json() };
}

describe("POST /api/recovery/register", () => {
  beforeAll(() => {
    vi.stubEnv("EMAIL_LOOKUP_SECRET", "test-email-lookup-secret");
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });
  beforeEach(() => {
    state.buckets = [];
    state.pending = [];
    state.mails = [];
    state.mailError = null;
    state.failuresCounted = 0;
    state.countError = null;
  });

  it("treats an address another account holds exactly like a new one, except for the mail", async () => {
    state.action = "reject-taken";
    const taken = await register("someone@example.test");
    const takenWrites = state.pending.map(withoutCode);
    const takenBuckets = state.buckets;
    expect(state.mails).toEqual([]);

    state.buckets = [];
    state.pending = [];
    state.action = "start-pending";
    const fresh = await register("someone@example.test");
    const freshWrites = state.pending.map(withoutCode);

    expect(taken).toEqual(fresh);
    expect(taken).toEqual({ status: 200, body: { pending: true } });
    expect(takenBuckets).toEqual(state.buckets);
    expect(state.buckets).toEqual([
      ["recovery-register", "code-send-account", "code-send-email", "code-send-email-day", "code-send-global"],
    ]);
    expect(takenWrites).toEqual(freshWrites);
    expect(freshWrites).toHaveLength(1);
    expect(state.mails).toEqual([{ to: "someone@example.test", code: state.pending[0].code }]);
    expect(state.failuresCounted).toBe(0);
  });

  it("counts an email that could not be sent, and answers the same", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      state.action = "start-pending";
      state.mailError = new Error("refused someone@example.test");
      const answer = { status: 200, body: { pending: true } };
      expect(await register("someone@example.test")).toEqual(answer);
      await vi.waitFor(() => expect(state.failuresCounted).toBe(1));

      // Before 0012 is applied the count fails too: logged, never thrown.
      state.countError = Object.assign(new Error("someone@example.test"), { code: "42P01" });
      expect(await register("someone@example.test")).toEqual(answer);
      await vi.waitFor(() => expect(log).toHaveBeenCalledWith("MAIL_FAILURE_COUNT_FAILED Error 42P01"));
      expect(state.failuresCounted).toBe(1);
      expect(JSON.stringify(log.mock.calls)).not.toContain("someone@example.test");
    } finally {
      log.mockRestore();
    }
  });

  it("refuses a body that is not JSON", async () => {
    const response = await POST(
      new Request("http://localhost/api/recovery/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "email=someone@example.test",
      }),
    );
    expect(response.status).toBe(400);
    expect(state.pending).toEqual([]);
  });
});
