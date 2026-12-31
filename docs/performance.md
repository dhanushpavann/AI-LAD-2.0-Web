[AI LAD 2.0](../README.md) / Evaluation

# Measuring what the detector missed

On the held-out operating system logs, predicting “normal” for every event would give **99.84% accuracy** while missing all 108 labeled positives. The tables below keep the missed events and false alarms visible.

## How the comparison was set up

Three captures from the [AIT Log Data Set V2.0](sources.md#ait) supported development and threshold selection. Five other captures were held back. Each capture describes simulated activity in a research network. Shared software and scenarios limit how much these numbers can say about a new organization.

The evaluator processed 123,313 lines in chronological streams separated by capture, host and category. It excluded 18,492 previously seen normalized messages from the main counts. The remaining **104,821 lines** included **4,255 attack-associated lines**. Unlabeled lines counted as negatives for this evaluation. A line is the unit of measurement. Many lines can describe one action.

The evaluation uses the frozen detector on ordered batches. An uploaded file can provide later context. A stream has only the events available at that moment. The demo contains no labels and was not used to calculate these tables.

## Results across the five held-out captures

Counts are pooled before calculating percentages. Each mode sees the same events. The last column counts captures that met every target in the category.

| Category | Mode | TP | FP | FN | Precision | Recall | F1 | FPR | Passed |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Operating system | Advanced ML | 96 | 0 | 12 | 100.00% | 88.89% | 94.12% | 0.00% | 5/5 |
| Operating system | Rule-based | 95 | 0 | 13 | 100.00% | 87.96% | 93.60% | 0.00% | 4/5 |
| Operating system | Hybrid | 96 | 0 | 12 | 100.00% | 88.89% | 94.12% | 0.00% | 5/5 |
| Authentication | Advanced ML | 62 | 0 | 0 | 100.00% | 100.00% | 100.00% | 0.00% | 5/5 |
| Authentication | Rule-based | 62 | 4 | 0 | 93.94% | 100.00% | 96.88% | 0.02% | 5/5 |
| Authentication | Hybrid | 62 | 4 | 0 | 93.94% | 100.00% | 96.88% | 0.02% | 5/5 |
| Application | Advanced ML | 4,082 | 20 | 3 | 99.51% | 99.93% | 99.72% | 0.13% | 5/5 |
| Application | Rule-based | 4,085 | 114 | 0 | 97.29% | 100.00% | 98.62% | 0.74% | 2/5 |
| Application | Hybrid | 4,085 | 114 | 0 | 97.29% | 100.00% | 98.62% | 0.74% | 2/5 |

The targets were precision of at least 85%, recall of at least 80%, F1 of at least 82% and a false positive rate of at most 5%. A strong pooled result can hide weaker captures.

- **Precision** asks how often a flagged event had a positive label. Divide true positives by all flags.
- **Recall** asks how many positive lines the detector found. Divide true positives by all labeled positives.
- **F1** is the harmonic mean of precision and recall.
- **False positive rate (FPR)** divides false positives by the number of negative lines.

## A decision with a measurable cost

For the 19,543 application lines, Hybrid found three extra labeled positives relative to Advanced ML, alongside 94 additional false positives. That is roughly 31 extra false alarms for each extra positive found. The preferred tradeoff depends on the cost of missing the activity and how much review time is available.

## What happened on unfamiliar templates?

A stricter filter kept just 4,442 lines with unfamiliar normalized templates and message bodies. The model still saw the surrounding stream. This is a subset of the first comparison.

| Advanced ML | Lines | Positive labels | Missed | False positives | Recall | FPR |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Operating system | 275 | 55 | 11 | 0 | 80.00% | 0.00% |
| Authentication | 126 | 40 | 0 | 0 | 100.00% | 0.00% |
| Application | 4,041 | 4,007 | 3 | 14 | 99.93% | 41.18% |

The application subset has only 34 negatives. Advanced ML flagged 14 of them. The resulting 41.18% FPR coexists with a 99.79% F1 because positives dominate the subset. Rule-based and Hybrid each flagged 27 of those 34 negatives. Across the three categories and three modes, only five of nine combinations met every target here.

A useful next evaluation would freeze the detector, collect independent labeled streams from different systems and include more routine events with unseen templates. It should measure incident-level outcomes separately from line-level recall.

## Recompute the numbers

Run `python3 examples/metrics.py` from the repository root. It reads the [aggregate confusion counts](../examples/results.json) for both subsets. The counts support metric verification. Reproducing inference would also require the private weights and source data.

The [model performance screen](../screenshots/performance.png) shows a different, optional local comparison that includes familiar datasets. Its percentages answer a different question from the held-out study.

[Next · Security and privacy](security.md)
