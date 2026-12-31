"""Recompute event-level metrics from AI LAD's public evaluation counts."""

import json
from pathlib import Path


def percent(numerator, denominator):
    if denominator == 0:
        return "n/a"
    return f"{100 * numerator / denominator:.2f}%"


def measures(row):
    tp, fp, tn, fn = (row[k] for k in ("tp", "fp", "tn", "fn"))
    if any(type(n) is not int or n < 0 for n in (tp, fp, tn, fn)):
        raise ValueError("Confusion counts must be nonnegative integers.")
    return {
        "Precision": percent(tp, tp + fp),
        "Recall": percent(tp, tp + fn),
        "F1": percent(2 * tp, 2 * tp + fp + fn),
        "FPR": percent(fp, fp + tn),
    }


def main():
    results = Path(__file__).with_name("results.json")
    rows = json.loads(results.read_text(encoding="utf-8"))
    for sample in dict.fromkeys(row["sample"] for row in rows):
        print(f"\n{sample}")
        print(f"{'Category':<19} {'Mode':<13}  Precision   Recall       F1      FPR")
        for row in rows:
            if row["sample"] != sample:
                continue
            values = measures(row)
            print(
                f"{row['category']:<19} {row['mode']:<13}  "
                f"{values['Precision']:>9} {values['Recall']:>8} "
                f"{values['F1']:>8} {values['FPR']:>8}"
            )


if __name__ == "__main__":
    main()
