-- Feedback sent from the iOS app: "ios" joins the platforms a row may name.
--
-- Widens the check of 0009; every row already there passes it. Safe to run
-- again. Apply before deploying code that writes "ios": code from before it
-- never does, so either order of the two is fine for the web and Android.

ALTER TABLE feedback DROP CONSTRAINT IF EXISTS feedback_platform_check;

ALTER TABLE feedback
  ADD CONSTRAINT feedback_platform_check CHECK (platform IN ('web', 'android', 'ios'));
