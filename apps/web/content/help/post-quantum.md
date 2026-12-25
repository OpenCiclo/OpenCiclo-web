# Post-quantum encryption

A quantum computer that is large enough could break some of the cryptography the Internet uses today. Nobody is known to have one. But data copied now could be kept and opened later, and changing how software encrypts takes years. So Ciclo already uses algorithms meant to resist it.

**What you write in your diary was never at risk from this.** It has always been encrypted with AES-256, a kind of encryption a quantum computer does not break. What changed in December 2026 is everything around it: signing in, and invites between friends.

## What Ciclo uses, part by part

| Part | Algorithms | Against a quantum computer |
| --- | --- | --- |
| Your diary, and your friend list | AES-256-GCM | Resists it |
| Signing in | Ed25519 **and** ML-DSA-65 | Resists it once the change below is complete |
| New friend invites | ECDH P-256 **and** ML-KEM-768 | Resists it |
| The connection to www.openciclo.com | X25519 **and** ML-KEM-768 | Resists it, if your browser or phone supports it |

ML-KEM and ML-DSA are the names of two standards that NIST, the US standards institute, published in 2024 (FIPS 203 and FIPS 204).

Where two algorithms are listed, Ciclo uses both at once. This is called a hybrid. The new ones have been studied for less time than the old ones, so if someone found a flaw in one, the other would still protect you.

## The details

**Your diary.** The key comes from your 12 words, which hold 128 bits of randomness. NIST considers symmetric encryption with keys of that size or more good enough against quantum computers. Nothing had to be encrypted again, and your diary did not change.

**Signing in.** To prove that you hold your key, your device signs a one-time challenge. Now it signs twice, once with each algorithm. Both keys come from the same 12 words, so there is nothing new to write down, and email accounts work the same as before. The server learns your post-quantum key the next time you sign in with an updated version.

Until 1 April 2027 the server also accepts sign-ins from older versions of the app, which sign only once. After that day, an account that has its post-quantum key needs both signatures. If your app is too old by then, it asks you to update. Signing in never opens your diary: someone who managed to sign in as you would get the encrypted copy, which is of no use without your key. They could replace or delete that copy, though, and this is why signing in needs protecting too. An export you keep yourself covers you against that, whatever the cause.

**Friends.** When a friend accepts an invite, your two phones agree on a key. For new invites they do it with both algorithms. Friendships you already had keep the key they have. That key also depends on a random secret inside the invite link, which Ciclo's server never receives, so a copy of our database would not be enough to work it out, with or without a quantum computer. If you want a new key anyway, remove the friend and send a new invite.

A friend with an older version of the app cannot open a new invite: it says "This is not a Ciclo invite". They need to update first. If you use Ciclo on two devices, update the app on both before you invite someone: an older version cannot finish a new invite, and after 7 days it removes it.

**The connection.** Our server offers a post-quantum key exchange and uses it when your side offers it too, as current versions of the main browsers do. The Android app uses the phone's own connection code, which may not have it yet. Your diary is already encrypted before it is sent, so it does not depend on this.

## What this does not do

- It does not protect you from someone who has your 12 words, your password, or your unlocked phone. That is a far more likely problem than a quantum computer.
- On an email account, your diary is as safe as your password. Choose a long one.
- The certificates that prove a website is who it says it is still use classical signatures, everywhere on the web. That part has to change for the whole Internet.
- The software library we use for the two new algorithms ([noble-post-quantum](https://github.com/paulmillr/noble-post-quantum)) has not had an independent audit. This is one more reason to use both algorithms at once: a mistake in it cannot make Ciclo weaker than it was. Our tests also check it against OpenSSL.

## If you host Ciclo yourself

Apply `apps/web/drizzle/0010_pq_sign_in.sql` before you deploy a version that has it. The post-quantum connection depends on what sits in front of your app (your proxy or your hosting provider).

## Read more

- [How data is stored](/help/how-data-is-stored)
- [Threat model](https://github.com/OpenCiclo/OpenCiclo-web/blob/main/docs/threat-model.md)
- [NIST IR 8547: the transition to post-quantum standards](https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf)
