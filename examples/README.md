[AI LAD 2.0](../README.md) / Code examples

# Inspect the cost of a missed event

These examples illustrate the published evaluation. The [application source](../docs/source.md) lives under src/. They use the same [18 rows of aggregate counts](results.json). Neither example needs an account, a secret or a trained model.

## Python · Recalculate the results

With Python 3.9 or later, run this command from the repository root.

```sh
python3 examples/metrics.py
```

The [script](metrics.py) uses the standard library. In the application row for Advanced ML, compare the false positive rate of **0.13%** on held-out lines with **41.18%** on new patterns. The second estimate has only 34 negative observations.

## React · Compare decisions

Copy [ModeComparison.jsx](ModeComparison.jsx) and [results.json](results.json) into the same folder in a React project that supports JSX and JSON imports. Render the component from that folder.

```jsx
import ModeComparison from "./ModeComparison.jsx";

export default function App() {
  return <ModeComparison />;
}
```

Select **New patterns** and **Application**. The table shows three missed positives for Advanced ML and zero for Hybrid. Switch to **Held-out lines** to compare the number of additional false alarms.

## How to read the data

Each row contains one evaluation set, one category, one mode and four counts. `tp` and `fn` partition the labeled positives. `tn` and `fp` partition the negatives. The new-pattern rows are a subset of the held-out evaluation. Summing across modes or adding the two sets would count events more than once.

[Evaluation design and limitations](../docs/performance.md)
