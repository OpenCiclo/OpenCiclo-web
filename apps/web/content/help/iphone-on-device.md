# iPhone: keep the diary on the phone

The iPhone app can keep your diary only on the phone, with no account and no server. Pick **Only on this device** when you create an account.

## What is stored, and where

- The diary is encrypted on the iPhone the same way as a hosted diary: AES-256-GCM, with a key derived from your 12-word phrase. The file lives in the app's private storage.
- The 12-word phrase is encrypted with a key kept in the iPhone's Keychain. That key stays on this iPhone (it does not go to iCloud Keychain), so the app opens the diary without asking you for the phrase.
- Nothing goes to the Ciclo server. The one exception is the optional research pool (cycle lengths only), if you turn it on.
- iCloud and computer backups skip the diary and the phrase. A new iPhone does not get the diary on its own.

## The 12 words

You still get a 12-word phrase. Write it down. If you copy it, the copy stays on this iPhone (it is not offered to your other Apple devices) and is cleared about a minute later if nothing else was copied since. The app asks for the phrase only when it cannot open the diary by itself, for example after you turn off the iPhone's passcode with the app lock on.

## Lock with Face ID, Touch ID or passcode

Settings → Where your diary is stored. With the lock on:

- Ciclo asks for Face ID, Touch ID or your passcode when it opens, and again after 30 seconds in the background.
- The key that holds the phrase only works right after that check.
- Turning the lock off asks for the same check.

It needs a passcode set on the iPhone.

The app switcher never shows your diary, with or without the lock: Ciclo covers the screen as soon as you leave it. iOS does not let an app block screenshots, so the lock does not stop them.

If you turn off the iPhone's passcode, the key is deleted for good. The lock screen says so and asks for your 12 words instead. If you no longer have them, the lock screen can delete the diary on this iPhone; you type a word to confirm, and the diary is gone for good.

## Backups

There is no copy anywhere else. If you lose the iPhone or delete the app, the diary is gone unless you exported it. Export from Settings → Backup. The app asks what to do with the file: **Save on this phone** opens the iPhone's own screen to pick a folder (On My iPhone, or iCloud Drive), and **Share** opens the share sheet to send it to another app.

The export file is **not** encrypted. Keep it somewhere private.

## Moving between the phone and the cloud

Settings → **Where your diary is stored** shows where it is now. Pick the other option to move it, and confirm:

- **In the Ciclo cloud** uploads the encrypted diary as a 12-word account, then deletes the copy on the phone. If that phrase already had a hosted diary, the two are combined.
- **Only on this device** (from a hosted account) saves the diary on the phone, then deletes the hosted account, including email sign-in.

Either way, the old copy is deleted only after the new one is saved. Moving to the phone copies the latest diary from the cloud first, so entries made on another device in the meantime come along; if another device saves during the move, nothing is moved and you can try again.

If the connection drops at the last step, the diary stays on the phone either way. Settings then says whether the copy in the cloud may still be there. To delete it, sign in on the Ciclo website and use **Delete account**.

After **In the Ciclo cloud** you sign in with the 12-word phrase. To sign in with an email and password again, use **Settings → Add email and password**; the email has to be confirmed with a new 6-digit code.

## Delete

Settings → **Delete the diary on this device** removes the diary, the encrypted phrase, and the Keychain keys. It cannot be undone. Deleting the app (**Delete App**) removes the diary too; **Offload App** and **Remove from Home Screen** keep it.
