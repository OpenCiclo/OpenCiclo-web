# Architecture

OpenCiclo
Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
Python library and this page: Apache License 2.0. Apps (`apps/`): GNU AGPL 3.0, see [apps/LICENSE.md](apps/LICENSE.md)

OpenCiclo is two pieces. A **Python library** forecasts the next period from dates you already have. It never needs the internet. An optional **web app** (Ciclo) stores an encrypted diary and runs the same forecast in the browser. Vercel, Docker, or any host of the app sees ciphertext, not period dates.

How to host it, and what the calendar labels mean, is in Help (`/help`). This file is the engineering map.

## Principle

The forecasting library is independent of UI, accounts, sync, research contribution, and telemetry. Those concerns must not be imported by `openciclo.forecasting`.

```text
Data layer        schemas, validation, cycle construction
     ↓
Feature layer     lengths, recency weights, (later) optional signals
     ↓
Forecasting       V0 baselines / shrinkage → later probabilistic / hierarchical models
     ↓
Explanation       structured drivers, no fabricated causation
     ↓
API               openciclo.predict(...)  |  TypeScript port in apps/web (browser)
     ↓
UI / eval         V1 web app or benchmark harness
```

## Package map

| Module | Role |
| --- | --- |
| `openciclo.schemas` | Canonical Pydantic models |
| `openciclo.data` | Cycle math, validation, synthetic cohort, mcPHASES loader |
| `openciclo.features` | Recency weights and length summaries |
| `openciclo.models` | Baseline predictors, shrinkage, population prior |
| `openciclo.artifacts` | Published `released_model.json` (literature prior + hyperparameters; no microdata) |
| `openciclo.forecasting` | Length PMF, date mapping, public `predict` |
| `openciclo.explanations` | Driver lists for V0 |
| `openciclo.evaluation` | Walk-forward, metrics, Markdown/CSV reports |
| `openciclo.calibration` | Reliability-style summaries |
| `apps/web` | Next.js app: email+password or phrase identity, AES-GCM vault (diary schema v9), calendar, short day notes, estimated phases, patterns, Learn wiki, Help docs, TS forecast |
| `apps/mobile` | Android and iOS apps: a Capacitor shell around a static export of `apps/web` (see [docs/android.md](docs/android.md), [docs/ios.md](docs/ios.md)) |

## Data model (conceptual)

- **Cycle** — period start, optional end, observed vs unknown, source
- **Daily observation** — optional flow, cervical mucus, a symptom map, an optional temperature (degrees Celsius; logged and charted, never interpreted), and an optional short note (≤200 characters; encrypted in the web vault; unused by the Python forecast)
- **Prediction** — distribution, point, uncertainty, model version
- **Consent** — recovery email / research pool, stored apart from health plaintext

The web vault is a single AES-GCM blob. New symptom labels, the forecasting preference, and short day notes do not add Postgres columns. The monthly pool still uploads **cycle lengths only**. Estimated calendar phases (menstrual / follicular / ovulation / luteal), the estimated ovulation window and expected bleeding days are derived on-device from period starts, closed period lengths, the existing start forecast and a published luteal-phase distribution; they are not a fertility test. Intermenstrual bleeding is a diary symptom and never becomes a period start. Notes are private context only: they are never analyzed or sent to the research pool. Users can turn forecasts off; observed cycle and period statistics remain.

Period starts are calendar `date` values, not timezone-aware timestamps.

## Scientific engine vs browser port

The Python package is the source of truth. The V1 web app does **not** send period dates to a forecast API. It ports the released path (shrinkage median, k from the artifact, discrete Laplace 1–90) to TypeScript and checks it against `tests/fixtures/forecast_parity.json`.

`released_model.json` carries a prior taken from published literature plus the hyperparameters chosen on mcPHASES. No dataset's rows enter it; mcPHASES and Utah/Creighton metrics are documented as validation.

## V1 web runtime

```text
Email + password (recommended) or 12-word phrase
        ↓ password wraps BIP39 (email path) / phrase is the key
HKDF-SHA-256 → AES-256-GCM key + Ed25519 and ML-DSA-65 identity
        ↓
plaintext diary (memory only)
        ↓ AES-GCM
Neon Postgres ciphertext (no dates in the clear)
```

Identity is still a device-generated secret. Email never decrypts the diary: the user's password wraps the phrase. The server authenticates a signature over a short-lived challenge. There is no Clerk or Auth0.

Email accounts store a **password-wrapped** kit (PBKDF2-SHA-256 + AES-GCM). On a new browser, `POST /api/recovery/fetch` returns that ciphertext (rate-limited); the password unwraps it locally. The same kit may be cached in `localStorage`.

Optional research contribution POSTs cycle **lengths** (integers) with no public key. The server assigns an opaque `pool_id` and **does not** store `user_id → pool_id`. “Already contributed” is remembered on the device.

## Android app

The Android app runs the same React screens, crypto, and forecast code as the web app. It is not a second implementation.

```text
apps/web  ── npm run build:android ──▶  out-android/ (static HTML + JS, *.android.tsx routes)
                                             ↓ cap sync
apps/mobile/android  (Capacitor WebView, served from https://localhost)
                                             ↓ native HTTP + cookie jar
Ciclo host /api  (same endpoints, same ciphertext-only vault)
```

Only platform services (secure key storage, biometrics, files) belong in native code.

On Android the diary can also stay on the phone with no account ("Only on this device"). It is the same sealed blob, saved to a file in the app's private storage instead of Postgres. The 12-word phrase is sealed by an Android Keystore key, optionally behind a fingerprint or screen-lock check. Details: [docs/android.md](docs/android.md).

## Local Python runtime

```text
local records → openciclo.predict → forecast object
```

No remote database is required for the library. The web app is an optional hosted UI, not a requirement to forecast.

## Privacy architecture

Default for the library: local only. For the web app: the host sees ciphertext, public key material, and (for email accounts) an HMAC email lookup. Research rows are unlinkable to accounts by design.

## Model versioning

A production forecast should be recoverable from:

`model version + user data + configuration (+ code version)`

V0 baselines are deterministic given those inputs (no RNG in `predict`).

## Out of scope for this layer

Native (Kotlin/Swift) reimplementations of the app, federated learning, custom cryptography, deep learning, confirmed ovulation/fertility claims, training on the anonymous pool.
