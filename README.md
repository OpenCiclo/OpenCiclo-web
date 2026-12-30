# OpenCiclo

**OpenCiclo is an open-source, privacy-first menstrual-cycle forecasting engine. It is designed to provide useful probabilistic cycle forecasts while keeping personal health data under the user's control.**

OpenCiclo  
Copyright © 2026  
Python library: Apache License 2.0. Apps (`apps/`): GNU AGPL 3.0. See [License](#license).

Ciclo provides cycle forecasts. Forecasts can be wrong. Ciclo is not a medical device, diagnosis system, or contraceptive method.

## Why it exists

People who menstruate should be able to understand and forecast their cycle without surrendering sensitive health data to a company. The Python library is local-first: no account, no mandatory cloud, no mandatory telemetry. The optional V1 web app stores only AES-GCM ciphertext. The hosted instance is meant to run on **Vercel + Neon**. How to set that up, and what the UI labels mean, is in the in-app Help pages (`/help`).

V1 predicts only:

1. Next period start
2. Cycle length

From the calendar alone it estimates when ovulation may fall (a window of days, never a confirmation). It does **not** confirm ovulation, give safe days, detect pregnancy, or work as contraception. Do not use Ciclo as birth control or as medical advice.

## Studies

The released prior comes from **published literature**: a typical length of 29 days (MAD 3). No local dataset's rows enter `openciclo/artifacts/released_model.json`. mcPHASES chooses the hyperparameters; mcPHASES and Utah/Creighton validate the release.

| Study | Role | Link |
| --- | --- | --- |
| Bull et al. 2019 (612,613 cycles) | Published means behind the prior | [https://doi.org/10.1038/s41746-019-0152-7](https://doi.org/10.1038/s41746-019-0152-7) |
| Li et al. 2023, Apple Women's Health Study (165,668 cycles) | Published means behind the prior | [https://doi.org/10.1038/s41746-023-00848-1](https://doi.org/10.1038/s41746-023-00848-1) |
| mcPHASES 1.0.0 (Canada) | Hyperparameter selection and validation (MAE **3.51** days, n=130) | [https://physionet.org/content/mcphases/1.0.0/](https://physionet.org/content/mcphases/1.0.0/) |
| Utah / Creighton (1990–2013) | Validation of the release as shipped (MAE **3.04** days, n=2557) | [https://doi.org/10.7278/S50d-4gxs-s4hj](https://doi.org/10.7278/S50d-4gxs-s4hj) |


These numbers describe those cohorts. They are not worldwide product accuracy.

## Privacy

**Python library:** default mode is local only. See [PRIVACY.md](PRIVACY.md).

**V1 web app:** email + password (recommended) or super private 12-word phrase (no Clerk/Auth0). The diary is encrypted in the browser. Email accounts sync via a password-wrapped kit fetched on sign-in; email cannot decrypt by itself. Ciclo cannot reset your password or phrase. Optional anonymous research contribution sends cycle lengths with **no** `user_id → pool_id` map. No analytics.

## How forecasting works (high level)

OpenCiclo does not return a single “certain” date. Internally it produces a **probability distribution** over future dates and cycle lengths, then summarizes:

- most likely date
- probability within N days
- an uncertainty label (low / medium / high)

The current engine (**0.3**) uses interpretable statistical models: V0 baselines plus a shrinkage estimator toward a population prior taken from published literature. The default `predict()` configuration is the winner of a local mcPHASES timing evaluation with that prior fixed, stored as aggregate parameters in `openciclo/artifacts/released_model.json`. The web app ports that same path to TypeScript and checks it against Python parity fixtures.

Optional symptoms, temperature, and lab-style signals are stored in the data model but **are not used** by the forecast in this release. The app logs temperature and draws it as a chart; it does not interpret it.

## Status

- Python forecasting library: 0.3.0 timing models
- Population prior: published literature (Bull et al. 2019; Li et al. 2023)
- Walk-forward hyperparameter selection on **mcPHASES** (restricted, local)
- Utah/Creighton: validation only
- Synthetic benchmarks: CI only, **not** used to choose `model_id`
- Web app: `apps/web` (Next.js). Hosted path: Vercel + Neon. Local path: Next.js or Docker.
- Android app: `apps/mobile` (Capacitor shell around the web app). In development, not on Google Play yet.
- iOS app: the same shell for iPhone (`apps/mobile/ios`). CI runs it on a simulator; not tested on a real iPhone or on the App Store yet.
- Public research datasets: documented, not redistributed

Installers get the published prior. They do **not** need the mcPHASES or Utah CSVs to forecast.

## Install

Python 3.11 or newer:

```bash
python -m pip install -e ".[dev]"
```

Web app: see [apps/web/README.md](apps/web/README.md). Once it is running, product Help is at `/help`.

## Quick start

```python
from datetime import date

from openciclo import predict

forecast = predict(
    history=[date(2026, 5, 2), date(2026, 6, 1), date(2026, 6, 29)],
    reference_date=date(2026, 7, 20),
)
print(forecast.most_likely_date)
print(forecast.uncertainty)
print(forecast.probability_within_next_n_days[3])
```

A single remembered date is enough to produce a forecast. Uncertainty will be high.

## Tests

```bash
pytest
ruff check .
ruff format --check .
mypy openciclo
cd apps/web && npm test
```

Regenerate TypeScript parity vectors (does not change the released model):

```bash
python scripts/generate_forecast_parity.py
```



## Benchmarks

Hyperparameter selection and the release file (requires a local DUA copy of mcPHASES):

```bash
python -m openciclo.evaluation.mcphases --fit-release
```

CI / pipeline check on **SYNTHETIC / NON-PRODUCTION** data:

```bash
python -m openciclo.evaluation
```

Synthetic reports under `benchmarks/results/` do not choose the production `model_id`. Reproduce reports from code; do not invent metrics. Do not commit restricted CSVs.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md). Pull requests that change forecasting behavior must run the relevant benchmark suite and report old vs new metrics.

## Documentation


| Document                                     | Contents                                                          |
| -------------------------------------------- | ----------------------------------------------------------------- |
| [ARCHITECTURE.md](ARCHITECTURE.md)           | System layers, wallet, ciphertext, research pool                  |
| [PRIVACY.md](PRIVACY.md)                     | User-facing privacy explanation                                   |
| [DATASETS.md](DATASETS.md)                   | Dataset provenance and licenses                                   |
| [MODEL_CARD.md](MODEL_CARD.md)               | Released timing model (literature prior; mcPHASES, Utah validate) |
| [docs/research.md](docs/research.md)         | Literature notes and citations                                    |
| [docs/modeling.md](docs/modeling.md)         | Modeling assumptions                                              |
| [docs/evaluation.md](docs/evaluation.md)     | Walk-forward protocol and metrics                                 |
| [docs/api.md](docs/api.md)                   | Library API                                                       |
| [docs/threat-model.md](docs/threat-model.md) | Privacy/security threats                                          |
| [docs/kb/](docs/kb/README.md)                | Index of product Help articles (source: `apps/web/content/help/`) |
| [SECURITY.md](SECURITY.md)                   | Vulnerability reporting                                           |
| [apps/web/README.md](apps/web/README.md)     | Vercel + Neon (primary), local Next.js, Docker                    |
| [docs/android.md](docs/android.md)           | Android app: build, run on a phone, security, roadmap             |
| [docs/ios.md](docs/ios.md)                   | iOS app: what differs from Android, run it on a Mac, open work    |
| [agents.txt](agents.txt)                     | Map for coding agents                                             |




## License

All the code is open source, under two licenses:

| Part | License |
| --- | --- |
| Everything in `apps/`: the Ciclo web app, its server, the Android and iOS apps | [GNU AGPL 3.0](LICENSE-AGPL), version 3 only, with a permission for app stores ([apps/LICENSE.md](apps/LICENSE.md)) |
| Everything else: the Python library `openciclo`, its model, tests, benchmarks and docs | [Apache License 2.0](LICENSE) |

Both allow commercial use, modification and self-hosting. The difference is what you owe back. If you distribute a modified Ciclo app, or run one as a service for other people, the AGPL asks you to offer those people its source code under the same license. A diary holds health data, so anyone using a modified copy should be able to check what it does. The library asks only that you keep its notices, so research and other projects can build on it freely.

Versions of `apps/` from before this change were published under Apache-2.0 and stay available under it.

Neither license covers the names OpenCiclo and Ciclo or the round-sea logo. The logo files are all rights reserved. A fork must use its own name and logo before it is shared or run for other people. See [TRADEMARKS.md](TRADEMARKS.md).

## Limitations

- V0 baselines are not personalized hierarchical models.
- Default `predict()` loads aggregate parameters from `openciclo/artifacts/released_model.json` (literature prior; no microdata; one typical length for every age).
- Evaluation in this repo’s CI uses simulated cycles. Hyperparameter **selection** uses local mcPHASES when the DUA file is present.
- Forecasts are estimates with uncertainty. They are not diagnoses and not contraception.

