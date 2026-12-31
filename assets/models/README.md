[AI LAD 2.0](../../README.md) / Model assets

# Model assets

The application loads its detector artifacts here. This public directory documents their roles. It contains no model files.

| Component | Responsibility |
| --- | --- |
| Text encoder | Represent normalized messages as vectors |
| Text and context classifiers | Combine language features with evidence from related messages |
| Activity classifiers | Evaluate patterns in system, authentication and application events |

The deployed service manages encoder files separately from the trained artifacts. The original Isolation Forest experiments are outside the current default scoring path.

[Detection design](../../docs/machine-learning.md) · [Evaluation results](../../docs/performance.md) · [Try detection online](https://ai-lad-production.up.railway.app/)
