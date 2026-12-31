[AI LAD 2.0](../README.md) / Deployment

# Running the application on a small service

[Open AI LAD 2.0](https://ai-lad-production.up.railway.app/) · [View the architecture](../diagrams/architecture.svg)

The deployment uses a separate private application repository. This portfolio holds documentation and examples. Publishing the portfolio does not build or update the running service.

| Responsibility | Hosted implementation | Local option |
| --- | --- | --- |
| Interface and API | Railway serves the React build and FastAPI routes on one HTTPS domain | FastAPI on localhost |
| Detection | Python inference with a pinned MiniLM encoder and trained weights | Same detector with local model files |
| Persistence | Supabase PostgreSQL | SQLite or a configured PostgreSQL database |
| Interpretation | Optional cloud model through OpenRouter after confirmation | Optional local Qwen on compatible Apple Silicon |

## Release path

1. Build the React bundle and import worker with pinned dependencies.
2. Package the backend, selected demo assets and detector artifacts. Fetch the specified encoder revision during the build.
3. Verify detector files and model loading. At startup, connect with the restricted database role.
4. Check that the service can find the interface bundle, load the detector and read the database. Then verify a guest session, demo samples and a small end-to-end replay.

A passing health check covers core dependencies. An optional AI provider can still be unavailable. Provider errors leave detection available.

## What the memory budget changed

A single worker avoids keeping a second copy of model weights in memory. File parsing runs in a browser worker. The backend processes bounded inputs, admits one large preparation request at a time and keeps compact results while the browser controls playback.

These are **controlled local ARM64 Linux measurements** with one CPU, a 512,000,000-byte memory limit, no swap, a temporary database and no external network. The API and test client ran inside the budget. The browser and local Qwen ran outside it.

| Input rows | Alerts | Import time | Sampled process memory | Median dashboard time |
| ---: | ---: | ---: | ---: | ---: |
| 2,000 | 137 | 2.05 s | 230.3 MiB | 8.6 ms |
| 10,000 | 2,428 | 3.18 s | 238.6 MiB | 28.0 ms |
| 50,000 | 3,818 | 17.88 s | 274.1 MiB | 94.4 ms |
| 110,000 | 8,743 | 85.08 s | 414.0 MiB | 177.5 ms |

Memory was sampled every 100 ms. The process peak including startup was 427.1 MiB in the optimized run. The stress workload used separate data and relaxed test limits. Its 2,000-event row is unrelated to the OpenSSH walkthrough.

## What a visitor can expect

Hosted registered accounts have a 32 MiB workspace budget and a 50,000-log ceiling. The byte budget may fill first because stored events include detection details. The guest allowance is smaller. The service can pause on a constrained hosting plan. A local stress test does not guarantee the same throughput on Railway.

The release checks included a disposable PostgreSQL test suite, ordered replay on all three samples, guest deletion and a live 20-event deployment smoke test. The last test used a new guest workspace and signed out afterward.

[Return to the overview](../README.md)
