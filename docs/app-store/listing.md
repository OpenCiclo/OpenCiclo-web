# App Store listing (draft)

Status: **draft, not reviewed.** Spanish and English, from the same facts as the [Google Play listing](../play/listing.md): change both together. The rules at the top of that file apply here too (not a medical device, not a contraceptive, no claim the app cannot back).

App Store Connect counts characters. Limits: name 30, subtitle 30, promotional text 170, keywords 100 (commas included, no spaces after them), description 4000. `apps/web/lib/store-listings.test.ts` checks the counts written here.

## Addresses

| Field | Value |
| --- | --- |
| Privacy policy | `https://www.openciclo.com/privacy?lang=es` (Spanish), `?lang=en` (English) |
| Support | `https://www.openciclo.com/contact` |
| Marketing (optional) | `https://www.openciclo.com` |
| Category | Health & Fitness. Not Medical: Ciclo is not a medical device |
| Price | Free, no in-app purchases |

Before sending a build to review, set `APP_STORE_URL` (`apps/web/lib/app-target.ts`) and deploy the website: until then its privacy policy and `/delete-account` do not mention the iPhone app, and Apple reads them.

## Spanish (es-ES)

Name (23):

```text
Ciclo: diario menstrual
```

Subtitle (29):

```text
Cifrado, libre y sin anuncios
```

Promotional text (134):

```text
Tu diario del periodo, cifrado en tu iPhone antes de guardarse. Pronósticos con su margen de incertidumbre, sin falsas fechas exactas.
```

Keywords (88):

```text
periodo,regla,menstruación,calendario,ovulación,ciclo,síntomas,embarazo,privacidad,salud
```

Description (2126):

```text
Ciclo es un diario del periodo con pronósticos del ciclo, hecho por el proyecto de código abierto OpenCiclo. Tu diario se cifra en tu móvil antes de guardarse: ni siquiera nosotras podemos leerlo.

QUÉ PUEDES HACER
• Apuntar los días de regla y el sangrado, el moco cervical, la temperatura, síntomas, estados de ánimo, actividad sexual, tests de embarazo y de ovulación, tomas de la píldora y notas breves.
• Ver cuándo puede llegar tu próximo periodo, siempre con su margen de incertidumbre, nunca con una fecha falsamente exacta.
• Ver en el calendario las fases estimadas del ciclo y los días en que puede caer la ovulación (una estimación). Puedes ocultar todos los pronósticos en Ajustes.
• Ver la duración media de tus ciclos, cómo cambia con el tiempo y tus síntomas más frecuentes.
• Leer más de 100 artículos de salud con fuentes citadas sobre el ciclo, los síntomas y cuándo pedir ayuda.
• Exportar tu diario en JSON o CSV cuando quieras.
• Usar la app en 12 idiomas.

PRIVACIDAD DE VERDAD
• Tu diario se cifra en tu dispositivo con AES-256 antes de guardarse. El servidor solo guarda la copia cifrada y no puede leerla.
• Elige cómo entrar: correo y contraseña, una frase de 12 palabras sin correo, o «Solo en este dispositivo», sin cuenta ni servidor.
• Los pronósticos se calculan en tu móvil. Tus fechas no se envían a ningún sitio para hacer predicciones.
• Sin anuncios, sin analítica, sin rastreadores. No vendemos tus datos.
• Puedes borrar tu cuenta y todos tus datos desde Ajustes cuando quieras.
• El código es abierto: la app con licencia AGPL-3.0 y el modelo de pronóstico con Apache 2.0.

IMPORTANTE
Ciclo no es un dispositivo médico. No diagnostica, no trata y no previene ninguna enfermedad. No es un método anticonceptivo: no lo uses para evitar un embarazo. Tampoco es un test de ovulación ni de embarazo. Los pronósticos, las fases y la ovulación estimada son estimaciones y pueden fallar. Ante cualquier duda sobre tu salud, consulta a un profesional sanitario.

Política de privacidad: https://www.openciclo.com/privacy?lang=es
Borrar tu cuenta: https://www.openciclo.com/delete-account?lang=es
```

## English (en-US)

Name (27):

```text
Ciclo: private period diary
```

Subtitle (30):

```text
Encrypted. No ads. Open source
```

Promotional text (134):

```text
Your period diary, encrypted on your iPhone before it is saved. Forecasts with their range of uncertainty, never a falsely exact date.
```

Keywords (82):

```text
menstrual,cycle,tracker,calendar,ovulation,symptoms,pregnancy,privacy,health,women
```

Description (1957):

```text
Ciclo is a period diary with cycle forecasts, made by the open-source OpenCiclo project. Your diary is encrypted on your phone before it is saved: not even we can read it.

WHAT YOU CAN DO
• Log period days and flow, cervical mucus, temperature, symptoms, moods, sexual activity, pregnancy and ovulation tests, pill intake and short notes.
• See when your next period may come, always with its range of uncertainty, never a falsely exact date.
• See estimated cycle phases and the days ovulation may fall on (an estimate) on the calendar. You can hide all forecasts in Settings.
• See your average cycle length, how it changes over time, and your most logged symptoms.
• Read more than 100 health articles with cited sources about the cycle, symptoms, and when to seek care.
• Export your diary as JSON or CSV whenever you like.
• Use the app in 12 languages.

REAL PRIVACY
• Your diary is encrypted on your device with AES-256 before it is saved. The server keeps only the encrypted copy and cannot read it.
• Choose how to sign in: email and password, a 12-word phrase with no email, or "Only on this device", with no account and no server.
• Forecasts are calculated on your phone. Your dates are not sent anywhere to be predicted.
• No ads, no analytics, no trackers. We do not sell your data.
• Delete your account and all your data from Settings at any time.
• The code is open source: the app under AGPL-3.0, the forecast model under Apache 2.0.

IMPORTANT
Ciclo is not a medical device. It does not diagnose, treat or prevent any condition. It is not a contraceptive method: do not use it to avoid pregnancy. It is not an ovulation or pregnancy test either. Forecasts, phases and the estimated ovulation are estimates and can be wrong. For any question about your health, consult a doctor or another health professional.

Privacy policy: https://www.openciclo.com/privacy?lang=en
Delete your account: https://www.openciclo.com/delete-account?lang=en
```

## Notes for the reviewer (English)

```text
No account is needed to review Ciclo. On the first screen choose to create an account, then "Only on this device": the diary stays on the phone and every screen except Friends works. Friends needs an account on our server; "12-word phrase" creates one with no email.

The app is a diary with statistical forecasts. It is not a medical device, gives no diagnosis or treatment, and says so in the app and in this listing. Health articles cite their sources.

The diary is encrypted on the phone before it is stored or sent. We cannot read it, and it is kept out of iCloud backups. Accounts can be deleted in the app: Settings > Delete account and diary.

The code is open source: https://github.com/OpenCiclo/OpenCiclo-web
```

## Privacy answers ("App Privacy"): what the app sends

Facts from the code, for whoever fills in the form. Apple's own definitions decide the answers: read them on the day ("collect" means sent off the device in a way that lets you read it for longer than the request needs). The same facts, with retention and legal bases, are in the [data map](../play/privacy-checklist.md).

| Data | Leaves the phone? | Can we read it? | Linked to the person? | Likely answer |
| --- | --- | --- | --- | --- |
| Diary (health, sexual activity, notes, pregnancy) | Only with an account, encrypted on the phone | No: we have no key | It sits in the account's row | Decide with Apple's definition. The careful answer is to declare Health and Sensitive Info: linked, app functionality, no tracking |
| Email address | Only when signing up or in with email | In memory; stored as a keyed hash | Yes | Email Address: linked, app functionality |
| Public key, days the app was opened | With an account | Yes | Yes | User ID and Product Interaction: linked, app functionality and analytics (we count active accounts) |
| Feedback text, optional email | Only when she sends it | Yes, plain text | No account with it | Customer Support: not linked, unless she types her email |
| Research pool: cycle lengths | Off by default. Today nothing is uploaded | Yes | No | Declare Health (not linked) if the pool ever uploads |
| Advertising, location, contacts, identifiers for tracking | Never | - | - | Not collected. "Data used to track you": none |

Copy the same answers into `NSPrivacyCollectedDataTypes` in `apps/mobile/ios/App/App/PrivacyInfo.xcprivacy`.

## Export compliance

App Store Connect asks about encryption with the first build. The facts:

- Ciclo encrypts the person's own diary. Encryption is not a side feature, so do not answer "no encryption".
- It uses published, standard algorithms only: AES-256-GCM, PBKDF2 and HKDF with SHA-256, Ed25519, ECDH P-256, and the NIST post-quantum standards ML-KEM-768 (FIPS 203) and ML-DSA-65 (FIPS 204). Part of it runs in the app's own code (the `@noble` libraries), not only in iOS.
- The source code is public.

Whether that needs a French declaration or a yearly report in the US is a legal question. Apple's form asks for the documents it needs. `ITSAppUsesNonExemptEncryption` is left out of `Info.plist` until it is answered; add it then, so that App Store Connect stops asking on every upload.

## Screenshots

- iPhone 6.9" (1320 × 2868 or 1290 × 2796) is the required size; App Store Connect scales it down for smaller iPhones.
- iPad 13" (2064 × 2752) is required too while the app supports iPad (see the decision in [ios.md](../ios.md)).
- Take them on a simulator with a made-up diary, never a real one.
