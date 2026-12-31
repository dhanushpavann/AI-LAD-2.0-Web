[![AI LAD 2.0 | Log anomaly detection and incident investigation by Dhanush Pavan](diagrams/cover.svg)](https://ai-lad-production.up.railway.app/)

[![Build and test](https://github.com/dhanushpavann/AI-LAD-2.0-Web/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/dhanushpavann/AI-LAD-2.0-Web/actions/workflows/ci.yml) [![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](src/main.jsx) [![Python 3.11](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)](docs/source.md#build-and-test) [![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)](src/backend/app.py) [![Code license MIT](https://img.shields.io/badge/Code-MIT-7664C4)](LICENSE-MIT)

> [!IMPORTANT]
> **This is the public demo repository for AI LAD 2.0.** Active development continues in a private repository. [See what’s included](#public-demo-vs-private-application).

**[Launch AI LAD](https://ai-lad-production.up.railway.app/)** · [Explore the source](docs/source.md) · [Watch the walkthrough](demo/walkthrough.gif) · [Engineering guide](AI-LAD-Documentation.pdf) · [Benchmarks](docs/performance.md) · [Releases](https://github.com/dhanushpavann/AI-LAD-2.0-Web/releases)

**AI LAD 2.0** detects unusual activity in operating system, authentication and application logs. Analysts can replay an import, inspect the events behind an alert and follow related activity through an incident timeline.

The [React client](src/) is available here alongside [selected Python modules](src/backend/). Build the client and run the public tests locally. Use the [hosted app](https://ai-lad-production.up.railway.app/) for live detection and the complete investigation workflow.

[![AI LAD overview after replaying the OpenSSH sample. The dashboard shows event volume, flagged events and approximate source countries.](screenshots/overview.png)](docs/walkthrough.md)

## Try it without an account

1. Open the [live workspace](https://ai-lad-production.up.railway.app/) and choose **Try demo data**.
2. Select **Authentication**, keep **Advanced ML**, then start **Live replay**. Choose **Instant analysis** to skip the playback delay.
3. Open **Alerts → Incidents** and look for `account17`. Compare the two failures in the latest group with the wider burst from the same IP.

The samples contain masked historical events. Use them instead of uploading confidential logs. Signing out removes the guest workspace.

## One investigation, two ways to group evidence

In the recorded OpenSSH run, **2,000 events** produced **1,390 alerts** grouped into **333 incidents**. The counts describe the review queue. An analyst still needs to verify what happened.

| [Event evidence](screenshots/case-event.png) | [Incident timeline](screenshots/case-note.png) |
| --- | --- |
| [![An IP-based login burst on a failed password event](screenshots/case-event.png)](screenshots/case-event.png) | [![Two alerts linked to one account, with an analyst note](screenshots/case-note.png)](screenshots/case-note.png) |
| One source IP crossed the failed sign-in threshold. | The latest group for this account contains two related failures. |

[Follow this case](docs/walkthrough.md) · [Browse all screens](screenshots/README.md)

## Public demo vs. private application

The public repository contains the complete React client. To run detection and investigate incidents, use the [hosted application](https://ai-lad-production.up.railway.app/).

| Component | Similarity | Basis for comparison |
| --- | ---: | --- |
| React frontend | 10/10 | All 10 client files match the private version byte for byte. |
| UI and visualizations | 10/10 | The dashboard, charts, threat globe and styles use the same source files. |
| Folder structure | 8/10 | The public tree preserves 12 of the 15 original directory paths. |
| Backend modules | 2.5/10 | Six of 24 Python modules are represented. One is complete and five contain selected functions or classes. |
| Core ML implementation | 0/10 | The [model design](docs/machine-learning.md) is public. Inference code and trained weights remain private. |
| Overall source size | 5.4/10 | Source files under `src/` total 54% of the private version’s size in bytes. |
| Representation of the full project | 9/10 (estimate) | The [walkthrough](docs/walkthrough.md) and live demo cover the investigation workflow from log import to incident review. |

These figures compare the two repositories at the time of publication. The final row is a qualitative assessment. Source size alone cannot tell you how much functionality runs locally.

## Source code

| Area | Start here |
| --- | --- |
| React workspace | [Dashboard](src/main.jsx) · [Live monitor and replay](src/Monitor.jsx) · [Charts and globe](src/Visuals.jsx) |
| File ingestion | [Import worker](src/import.worker.js) · [CSV and stream parsing](src/data.js) · [Event validation](src/backend/api/events.py) |
| Event context | [Timestamps](src/backend/detectors/event_time.py) · [Behavior and incident grouping](src/backend/detectors/behavior.py) |
| Evaluation | [Performance screen](src/Performance.jsx) · [Metric calculations](src/backend/api/performance.py) · [Report formatting](src/backend/api/reports.py) |
| Application delivery | [React build](scripts/build.mjs) · [FastAPI interface routes](src/backend/app.py) · [Tests](tests/) |

[Build and test the public code](docs/source.md#build-and-test) · [Read the source guide](docs/source.md)

## System design

| Area | Design choice |
| --- | --- |
| [Architecture](docs/architecture.md) | A browser worker parses files. FastAPI scores ordered batches and serves the React workspace from one origin. |
| [Detection](docs/machine-learning.md) | MiniLM embeddings, logistic regression, three Extra Trees classifiers and contextual rules support three detection modes. |
| [Investigation](docs/walkthrough.md) | Analysts inspect evidence, prioritize groups, record feedback and export reports. |
| [Security](docs/security.md) | Server-side sessions, guest limits, scoped queries and explicit consent for cloud analysis. |
| [Deployment](docs/deployment.md) | One Railway service, PostgreSQL on Supabase and a separate local SQLite option. |

## How well does it detect anomalies?

Five held-out [AIT research captures](https://zenodo.org/records/5789064) supplied **104,821 evaluated lines** after overlap filtering. These are event-level results for Advanced ML in that test environment.

| Log category | Labeled positives | Precision | Recall | F1 |
| --- | ---: | ---: | ---: | ---: |
| Operating system | 108 | 100.00% | 88.89% | 94.12% |
| Authentication | 62 | 100.00% | 100.00% | 100.00% |
| Application | 4,085 | 99.51% | 99.93% | 99.72% |

**The hardest result to interpret** was an application F1 of 99.79% on a stricter subset of unfamiliar patterns. Only 34 lines in that subset counted as negatives, and the detector flagged 14 of them. The [evaluation report](docs/performance.md) explains the split, the false positives and how the three modes compare.

## Explore the engineering

- [Recalculate the metrics in Python](examples/metrics.py) using [published confusion counts](examples/results.json).
- [Inspect the React comparison component](examples/ModeComparison.jsx) and [run the examples](examples/README.md).
- [Read the illustrated guide](AI-LAD-Documentation.pdf) for the full path from import to investigation.

The hosted service supplies the private scoring engine. Trained weights, training data, account services and deployment configuration are excluded from this repository.

## From desktop to web

The [original AI LAD](https://github.com/dhanushpavann/AI-LAD-Lightweight-Log-Anomaly-Detection-System-with-Hybrid-Detection-and-LLM---Assisted-Analysis) let an analyst monitor logs and investigate alerts on one computer. AI LAD 2.0 moves that workflow into a browser. An analyst can now replay an import, follow a burst of events into an incident and record a decision alongside the evidence.

| Original AI LAD · Desktop | AI LAD 2.0 · Web |
| :---: | :---: |
| [![Original CustomTkinter dashboard showing the detection trend and recent alerts](screenshots/original-dashboard.png)](screenshots/original-dashboard.png) | [![React security overview showing log activity, threat origins and recent alerts](screenshots/overview.png)](screenshots/overview.png) |

The [desktop screenshot](https://github.com/dhanushpavann/AI-LAD-Lightweight-Log-Anomaly-Detection-System-with-Hybrid-Detection-and-LLM---Assisted-Analysis/blob/d6eb17445fae623dbcc6ec553d69df4d3de670b7/assets/ss/DashBoard%20UI.png) shows simulated events. The web screenshot shows a masked OpenSSH replay. The counts come from different inputs.

| Feature | Original AI LAD | AI LAD 2.0 |
| --- | --- | --- |
| Interface | Python and CustomTkinter | React client and FastAPI service |
| Storage | Local SQLite database | PostgreSQL on the hosted service, SQLite for local use |
| Detection | TF-IDF, Isolation Forest and heuristic rules | MiniLM, logistic regression, category-specific Extra Trees classifiers and contextual rules |
| Monitoring | Live log feed and detection trends | Timestamp-based replay, adjustable speed and an interactive threat globe |
| Investigation | Alert details, response rules, reports and optional AI forensics | Related alerts grouped into incidents, analyst notes and feedback |
| Evaluation | Command-line evaluation and benchmark scripts | Interactive confusion matrix and [comparisons across three detection modes](docs/performance.md) |

[Original desktop source](https://github.com/dhanushpavann/AI-LAD-Lightweight-Log-Anomaly-Detection-System-with-Hybrid-Detection-and-LLM---Assisted-Analysis) · [Web source guide](docs/source.md) · [Changelog](CHANGELOG.md)

---

**[Dhanush Pavan](https://github.com/dhanushpavann)** · [Sources and acknowledgments](docs/sources.md) · [Security policy](SECURITY.md) · [Code license](LICENSE-MIT) · [Usage terms](LICENSE)
