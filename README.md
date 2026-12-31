[![AI LAD 2.0 | Log anomaly detection and incident investigation by Dhanush Pavan](diagrams/cover.svg)](https://ai-lad-production.up.railway.app/)

<p align="center">
  <a href="https://github.com/dhanushpavann/AI-LAD-2.0-Web/actions/workflows/ci.yml"><img alt="Build and test" src="https://github.com/dhanushpavann/AI-LAD-2.0-Web/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="src/main.jsx"><img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&amp;logoColor=white"></a>
  <a href="docs/source.md#build-and-test"><img alt="Python 3.11" src="https://img.shields.io/badge/Python-3.11-3776AB?logo=python&amp;logoColor=white"></a>
  <a href="src/backend/app.py"><img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-009688?logo=fastapi&amp;logoColor=white"></a>
  <a href="LICENSE-MIT"><img alt="Code license MIT" src="https://img.shields.io/badge/Code-MIT-7664C4"></a>
</p>

<p align="center">
  <strong><a href="https://ai-lad-production.up.railway.app/">Launch AI LAD</a></strong> &nbsp;·&nbsp;
  <a href="demo/walkthrough.gif">Watch the walkthrough</a> &nbsp;·&nbsp;
  <a href="AI-LAD-Documentation.pdf">Engineering guide (PDF)</a> &nbsp;·&nbsp;
  <a href="https://github.com/dhanushpavann/AI-LAD-2.0-Web/releases">Releases</a>
</p>

**AI LAD 2.0** detects unusual activity in operating system, authentication and application logs. Replay a log file, inspect the events behind an alert and follow related activity through an incident timeline.

> [!IMPORTANT]
> **This is the public demo repository for AI LAD 2.0.** Active development continues in a private repository.
>
> You can build the complete [React client](src/) and test [selected Python modules](src/backend/) locally. Use the [hosted app](https://ai-lad-production.up.railway.app/) for live detection and the full investigation workflow. [See what’s included](#public-demo-vs-private-application).

[![AI LAD overview after replaying the OpenSSH sample. The dashboard shows event volume, flagged events and approximate source countries.](screenshots/overview.png)](docs/walkthrough.md)

[Try the demo](#try-it-without-an-account) · [System design](#system-design) · [Benchmarks](#how-well-does-it-detect-anomalies) · [Source code](#source-code) · [Desktop vs. web](#from-desktop-to-web)

## Try it without an account

1. **Choose a sample.** Open the [live workspace](https://ai-lad-production.up.railway.app/) and select **Try demo data**. Each sample contains 2,000 masked historical events.
2. **Start the analysis.** Select **Authentication** and keep **Advanced ML**. Choose **Live replay** to watch the timeline fill in, or **Instant analysis** to skip the playback delay.
3. **Investigate an account.** Open **Alerts → Incidents**, find `account17` and compare the two failures in its latest incident with the wider burst from the same IP.

> [!TIP]
> Use the bundled samples instead of uploading confidential logs. Export any investigation you want to keep before signing out. Signing out removes the guest workspace.

## One investigation, two ways to group evidence

The recorded OpenSSH replay produced the following review queue.

| Events processed | Alerts raised | Incidents to review |
| :---: | :---: | :---: |
| **2,000** | **1,390** | **333** |

**Why does the alert mention at least five failures when the incident shows only two?** The alert counts failed sign-ins from one IP address. The incident groups related alerts for one account. A single IP can try several accounts.

| [Event evidence](screenshots/case-event.png) | [Incident timeline](screenshots/case-note.png) |
| --- | --- |
| [![An IP-based login burst on a failed password event](screenshots/case-event.png)](screenshots/case-event.png) | [![Two alerts linked to one account, with an analyst note](screenshots/case-note.png)](screenshots/case-note.png) |
| **By IP** · At least five failed sign-ins came from the same address within 60 seconds. | **By account** · The latest group for `account17` contains two related failures and an analyst note. |

An analyst still needs to verify what happened. A useful next check is whether a successful sign-in followed the failures.

[Follow this case](docs/walkthrough.md) · [Browse all screens](screenshots/README.md)

## System design

[![The React workspace sends ordered log batches to FastAPI on Railway. The service scores events, stores investigations in Supabase PostgreSQL and can send masked excerpts to Cloud AI after confirmation.](diagrams/architecture.svg)](docs/architecture.md)

| Area | Design choice |
| --- | --- |
| [Architecture](docs/architecture.md) | A browser worker parses files. FastAPI serves React and scores ordered batches on the same origin. |
| [Detection](docs/machine-learning.md) | MiniLM embeddings, logistic regression, three Extra Trees classifiers and contextual rules support three detection modes. |
| [Investigation](docs/walkthrough.md) | Analysts inspect evidence, prioritize groups, record feedback and export reports. |
| [Security](docs/security.md) | The server checks sessions, limits guest access and scopes queries to each workspace. Cloud analysis requires explicit consent. |
| [Deployment](docs/deployment.md) | One Railway service, PostgreSQL on Supabase and a separate local SQLite option. |

### Choosing a detection mode

- **Advanced ML** combines message text with activity patterns, such as a burst of requests.
- **Rule-based** matches explicit conditions so you can trace an alert to a specific pattern.
- **Hybrid** accepts evidence from either path. It can catch additional events at the cost of more false positives.

When enabled, behavioral checks can contribute to all three modes. Each event receives one verdict. Optional AI forensics helps explain the evidence after detection.

## How well does it detect anomalies?

**Advanced ML** was evaluated on **104,821 log lines** from five held-out [AIT research captures](https://zenodo.org/records/5789064) after filtering out previously seen messages. The percentages below measure individual events in that research environment. The guest demo uses separate, unlabeled samples.

| Log category | Labeled positives | Precision | Recall | F1 |
| --- | ---: | ---: | ---: | ---: |
| Operating system | 108 | 100.00% | 88.89% | 94.12% |
| Authentication | 62 | 100.00% | 100.00% | 100.00% |
| Application | 4,085 | 99.51% | 99.93% | 99.72% |

> [!NOTE]
> **Why a high F1 can hide false alarms.** On a stricter subset of unfamiliar application patterns, F1 reached **99.79%**. Only 34 lines counted as negatives, and the detector flagged 14 of them. That gives a **41.18% false-positive rate** on that subset.

[Compare all three modes and review the evaluation method](docs/performance.md) · [Inspect the confusion counts](examples/results.json)

## Public demo vs. private application

The [hosted application](https://ai-lad-production.up.railway.app/) runs the private scoring engine. This repository includes the complete React client and selected backend code. Trained weights, inference code, training data, account services and deployment configuration stay private.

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

[Explore the source guide](docs/source.md) · [Build and test the public code](docs/source.md#build-and-test)

<details>
<summary><strong>Local setup and test commands</strong></summary>

Run these commands from the repository root with **Node.js 22** and **npm**.

```sh
npm ci
npm test
npm run build
```

The build creates `AI LAD 2.0.html`. It contains the browser interface. The full interactive workspace requires the hosted service.

For the public backend tests, use **Python 3.11 or newer**. On macOS or Linux, run the following commands.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m pytest tests -q
```

On Windows, use `.venv\Scripts\python.exe` for the environment commands. The public tests run without an account or API key.

</details>

## Explore the engineering

- **Recalculate the benchmarks.** Run the [Python example](examples/metrics.py) against the [published confusion counts](examples/results.json) with `python3 examples/metrics.py`.
- **Compare the modes in React.** Inspect the [comparison component](examples/ModeComparison.jsx) and [run the examples](examples/README.md).
- **Trace a full investigation.** The [illustrated engineering guide](AI-LAD-Documentation.pdf) follows an import from the first log to the analyst’s decision.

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
