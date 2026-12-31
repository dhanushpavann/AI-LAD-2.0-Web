[AI LAD 2.0](../README.md) / Machine learning

# What makes a log unusual?

The word “failed” is useful, yet a failed attempt followed by normal recovery has a different meaning from a wave of failures across accounts. AI LAD uses message content, neighboring activity and explicit conditions to make that distinction.

![How event text, activity and rules form a verdict](../diagrams/detection.svg)

## From an isolation baseline to contextual detection

The early prototype represented terms with TF-IDF and used Isolation Forest to find observations isolated by short paths through random trees. A rare software message could look suspicious while a repeated login failure could look ordinary. Rarity was an imperfect proxy for the events an analyst cared about.

The current detector separates several questions.

| Question | Input and method |
| --- | --- |
| What does the message mean? | Normalize variable tokens for comparison. A local [MiniLM encoder](sources.md#model-and-software) represents text in 384 dimensions. |
| Which wording matters? | Hashed word sequences and character fragments supplement semantic features. A logistic classifier combines the evidence into a score. |
| Is this phrasing unfamiliar? | Compare related templates, local repetition and supporting phrases. Separate outcome checks help recover rare failures. |
| Does the sequence matter? | Category-specific Extra Trees classifiers use activity such as account relationships, service transitions, request bursts and recent frequency. |
| Is there an explicit explanation? | Contextual rules handle recognizable patterns. Behavioral checks can add a reason such as a concentrated burst of authentication failures. |

The three activity classifiers specialize in operating system, authentication and application events. Their votes can add evidence that a text-only pass misses. The model score helps rank evidence. It is not a calibrated probability of compromise. A value near one still needs an investigation.

## Three modes

- **Advanced ML** uses the text and activity models. The default is useful when the same issue has several phrasings.
- **Rule-based** uses explicit conditions. It helps an analyst trace a decision to a specific pattern.
- **Hybrid** accepts evidence from both. This can recover missed events at the cost of more false alerts.

Behavior and timing can contribute to any mode when enabled. A mode change applies to subsequent events. The application keeps one verdict per event even when multiple signals agree.

## Detection, correlation and explanation

**Detection** decides whether to flag an event. **Correlation** collects alerts that share an actor, source and compatible time window. **Forensics** can summarize evidence selected by the analyst. The local option uses Qwen2.5-1.5B-Instruct. The hosted option uses a cloud model through OpenRouter, after confirmation. Neither explanation path issues the original anomaly verdict.

For timestamped alerts, consecutive events can join a group when they are at most five minutes apart and the group spans no more than 30 minutes. A backward timestamp starts another group. For undated imports the system uses order and bounded row gaps instead. This keeps long-running recurring messages from turning into a single unlimited case.

## What analyst feedback can measure

Reviewing flagged records can reveal frequent false positives. It cannot identify events the model never flagged. Estimating recall requires independently labeled examples, including missed events. Feedback is stored separately, with no automatic retraining.

[Next · Evaluation and limitations](performance.md)
