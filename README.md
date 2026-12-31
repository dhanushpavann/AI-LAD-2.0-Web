[![AI LAD 2.0 | Log anomaly detection and incident investigation by Dhanush Pavan](diagrams/cover.svg)](https://ai-lad-production.up.railway.app/)

**[Open the live app](https://ai-lad-production.up.railway.app/)** · [Watch the walkthrough](demo/walkthrough.gif) · [Read the engineering guide](AI-LAD-Documentation.pdf) · [Explore the results](docs/performance.md)

AI LAD helps an analyst work through operating system, authentication and application logs. Pick an alert, inspect the original event, follow related activity and record what still needs investigation.

I built the project from a desktop prototype into a React and FastAPI application. The main engineering challenge was keeping detection consistent when the same logs arrive at different speeds.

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

## What I built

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

This public case study contains original examples, diagrams and evaluation summaries. The deployable application, model weights and training data stay in a separate private repository.

**[Dhanush Pavan](https://github.com/dhanushpavann)** · [Sources and acknowledgments](docs/sources.md) · [Usage terms](LICENSE)
