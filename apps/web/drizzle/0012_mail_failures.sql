-- Code emails that could not be sent, counted per UTC day, for the operator
-- console. The app answers "code sent" before it talks to the mail provider,
-- and the host's logs are short-lived: without this a refused email leaves no
-- trace.
--
-- A total per day and nothing else: no address, no HMAC of one, no code, no
-- account, no time of day. One row at most per day, so nothing prunes it.
-- Additive. The code works before this is applied (it only logs the failure,
-- and the console says the table is missing), so either order is fine.

CREATE TABLE IF NOT EXISTS mail_failure_days (
  day DATE PRIMARY KEY,
  failures INTEGER NOT NULL CHECK (failures > 0)
);
