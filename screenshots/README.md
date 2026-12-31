[AI LAD 2.0](../README.md) / Gallery

# Inside the workspace

These screens follow an isolated local guest session with masked [OpenSSH events](../docs/sources.md#loghub). Select any image to open it at full size. The hosted app has a different set of AI providers and reference files.

[Walkthrough](../docs/walkthrough.md) · [Held-out evaluation](../docs/performance.md) · [Live application](https://ai-lad-production.up.railway.app/)

## 01 · Start a session

| [Choose a workspace](sign-in.png) | [Select a source](demo-picker.png) |
| --- | --- |
| [![Choose a workspace](sign-in.png)](sign-in.png) | [![Select a source](demo-picker.png)](demo-picker.png) |
| Sign in or start as a guest. | Pick a log category, detection mode and replay speed. |

| [Instant analysis](instant-analysis.png) | [Live replay](replay.png) |
| --- | --- |
| [![Instant analysis](instant-analysis.png)](instant-analysis.png) | [![Live replay](replay.png)](replay.png) |
| Skip the playback delay and keep the same detector. | Follow the import in batches and pause delivery. |

## 02 · Inspect the activity

| [Overview](overview.png) | [Live monitor](live-monitor.png) |
| --- | --- |
| [![Overview](overview.png)](overview.png) | [![Live monitor](live-monitor.png)](live-monitor.png) |
| Compare the event count with the number of flags. | Inspect individual messages in the selected time period. |

| [Threat origins](origin-map.png) | [Threat intelligence](threat-intel.png) |
| --- | --- |
| [![Threat origins](origin-map.png)](origin-map.png) | [![Threat intelligence](threat-intel.png)](threat-intel.png) |
| Read the approximate distribution of flagged events. | Investigate an address and review application blocks. |

## 03 · Follow one case

| [Individual alerts](alerts.png) | [Incident groups](incidents.png) |
| --- | --- |
| [![Individual alerts](alerts.png)](alerts.png) | [![Incident groups](incidents.png)](incidents.png) |
| Filter the queue by status, severity and review. | See how many alerts share an actor and time window. |

| [Event details](case-event.png) | [Case timeline](case-note.png) |
| --- | --- |
| [![Event details](case-event.png)](case-event.png) | [![Case timeline](case-note.png)](case-note.png) |
| Inspect the reason behind a burst alert. | Choose a priority and record the follow-up question. |

## 04 · Review and respond

| [AI Forensics](forensics.png) | [Rule editor](rule-editor.png) |
| --- | --- |
| [![AI Forensics](forensics.png)](forensics.png) | [![Rule editor](rule-editor.png)](rule-editor.png) |
| The local edition offers Qwen for a selected event. The hosted edition offers Cloud AI to registered users. | Test how many historical alerts would match a condition. |

| [Response rules](response-rules.png) | [Reports](reports.png) |
| --- | --- |
| [![Response rules](response-rules.png)](response-rules.png) | [![Reports](reports.png)](reports.png) |
| Review the enabled rule and its action. Demo imports skip automated actions. | Choose the report scope, generate a document and reopen it later. |

## 05 · Compare and configure

| [Local mode comparison](performance.png) | [Check logs](comparison.png) |
| --- | --- |
| [![Local mode comparison](performance.png)](performance.png) | [![Check logs](comparison.png)](comparison.png) |
| The optional local reference set includes familiar sources. See the separate held-out evaluation. | An unlabeled source supplies counts of flagged and unflagged lines. |

**Settings** · Choose the default detector and review guest limits.

[![Settings](settings.png)](settings.png)
