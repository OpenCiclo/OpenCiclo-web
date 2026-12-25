-- Post-quantum sign-in: SHA-256 (hex) of the account's ML-DSA-65 public key.
--
-- The key comes from the same 12-word phrase as the Ed25519 one, so nothing new
-- has to be kept by anyone. Null until the account's first sign-in from a build
-- that has it; that sign-in fills it in, and from then on a sign-in must use
-- the same key (lib/server/pq-sign-in.ts). It is a public key's hash: it opens
-- nothing, and the encrypted diary is untouched.
--
-- Additive: a nullable column with no default changes only the catalog, not the
-- rows. Code from before it ignores it. Apply before deploying code that reads it.

ALTER TABLE accounts
  ADD COLUMN IF NOT EXISTS pq_pubkey_hash TEXT;
