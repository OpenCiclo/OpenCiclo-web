# Privacy (engineering)

OpenCiclo
Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
Apache License 2.0

User-facing text lives in [PRIVACY.md](../PRIVACY.md). The privacy policy the apps show at `/privacy` is [`apps/web/lib/privacy/policy.ts`](../apps/web/lib/privacy/policy.ts); the data map, processors and DPIA outline for the Google Play launch are in [play/privacy-checklist.md](play/privacy-checklist.md). The hosted Help article is `/help/how-data-is-stored`. This note is the contributor checklist.

In one line: the Python engine never needs a network; the web host stores ciphertext plus a public key hash (and, for email accounts, an HMAC of the email plus a password-wrapped phrase). Research rows are cycle lengths with **no** link back to an account.

## Defaults

| Control | Default |
| --- | --- |
| Python engine network | Not required |
| Web identity | Email + password (hidden BIP39 wrap) or a 12-word phrase generated in the browser |
| Telemetry | Off / not present |
| Recovery mailbox | On for email + password accounts |
| Research upload | Off until explicit opt-in |

The `openciclo` package must remain importable and testable with no sockets, credentials, or analytics. The web app must not import analytics SDKs.

## Data classes

| Store | Contents | Linked to account? |
| --- | --- | --- |
| `accounts` | `pubkey_hash`, Ed25519 pubkey, `pq_pubkey_hash` (SHA-256 of the ML-DSA-65 pubkey), AES-GCM ciphertext + nonce of the diary (schema v9: period starts, daily flow/mucus/symptoms/notes, forecasting preference, pregnancy dates when pregnancy mode was used, since v8 the Pregnancy symptom group on its days, "felt the baby move" included, and since v9 a day's temperature in degrees Celsius). No plaintext health columns. | Yes (the account *is* the pubkey) |
| `recovery_mailboxes` | HMAC(email), wrapped mnemonic, `account_id`, `verified_at` | Yes — this is optional PII. Created only after the 6-digit inbox code. |
| `mailbox_pending` | HMAC(email), wrapped kit, hashed 6-digit code, expiry | Yes — dropped on confirm or when the account is deleted (`ON DELETE CASCADE`) |
| `account_activity_days` | `account_id`, UTC date | Yes — one row per day the account opens the app |
| `friend_books` | `account_id`, sealed friend list (AES-GCM, key from the phrase), version | Yes — the host cannot read it |
| `friend_boxes` | hash of a random address and of its write token, sealed message of one fixed size, expiry | **No** — no account and no write time (docs/threat-model.md says what is left) |
| `feedback` | kind, text, optional contact email, platform, app version, language, time | **No** — plain text; the form says so |
| `rate_limit_hits` | bucket, keyed HMAC of an IP, an account or an email lookup, time | By keyed hash only; kept about a day |
| `mail_failure_days` | UTC date, how many code emails could not be sent that day | **No** — a total, never whose |
| `research_contributions` | `pool_id`, SHA-256 of a random contributor key kept in the encrypted diary, integer cycle lengths, day of the first and last upload | **No** — never symptoms, mucus, or dates |
| Device | “already contributed” flag, session keys, wrapped kit cache | Local only |
| The phone's password manager (Android 14+, only when the person asks) | The 12-word phrase, or the email and password | **No** — outside Ciclo: it may sync to the person's own account (Google by default); we never receive it or delete it |
| The iPhone's password manager (only when the person asks) | The 12-word phrase, or the email and password | **No** — outside Ciclo: iCloud Keychain may sync it to the person's other Apple devices, end-to-end encrypted; we never receive it or delete it |

Do not add `user_id` / `account_id` / `pubkey_hash` to `research_contributions`. A join table that maps account → pool_id is a de-anonymization bug.

## Logging

Never write period dates, recovery phrases, passphrases, AES keys, or forecasts with health fields to application logs, exception trackers, or URLs.

## Email + password sign-in

The mailbox stores a kit wrapped with PBKDF2-SHA-256 (WebCrypto) and AES-GCM under the user's password. Signup confirms the inbox with a hashed 6-digit code (`POST /api/recovery/register` then `POST /api/recovery/confirm`). Until confirm, there is no `recovery_mailboxes` row and `POST /api/recovery/fetch` answers with a decoy, as for any address without an account. On sign-in, the client may fetch that **ciphertext** from fetch (rate-limited) if it is not already in `localStorage`. Server-side code must not attempt to unwrap it. The password never leaves the browser in the clear. The plaintext email is used only in memory to send the code and is not stored in Postgres.

If a design would let the host restore the mnemonic from email alone, reject the design.

## Key loss

Lost mnemonic and lost wrap password ⇒ lost hosted diary. Document this in the UI before the user creates an account. There is no shadow email reset. Changing the wrap password in Settings while unlocked is allowed (re-wrap only). Export/import restores **diary data** into a new account; it does not restore the old keys.

## Threats

See [threat-model.md](threat-model.md).
