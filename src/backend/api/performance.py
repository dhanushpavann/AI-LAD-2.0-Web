"""Evaluate labeled decisions and pool confusion counts across sources."""

from .events import check

MODES = ("advanced", "heuristic_only", "hybrid")
TRAINING_SOURCES = frozenset(
    {"Apache", "Android", "Linux", "Mac", "OpenSSH", "Windows", "BGL", "Thunderbird"}
)


def _parse_bool_label(value: str | None) -> bool | None:
    text = str(value).strip().lower()
    if text in {
        "1",
        "true",
        "t",
        "yes",
        "y",
        "anomaly",
        "attack",
        "malicious",
        "positive",
        "pos",
    }:
        return True
    if text in {"0", "false", "f", "no", "n", "normal", "benign", "negative", "neg"}:
        return False
    return None


def ratio(a, b):
    return a / b if b else None


def metrics(predictions, labels):
    flagged = sum(predictions)
    result = {"flagged": flagged, "rate": flagged / len(predictions)}
    if labels is None:
        return result
    tp = sum(p and y for p, y in zip(predictions, labels, strict=True))
    fp = flagged - tp
    fn = sum(labels) - tp
    tn = len(labels) - fp - tp - fn
    return counted_metrics(tp, fp, tn, fn)


def counted_metrics(tp, fp, tn, fn):
    count = tp + fp + tn + fn
    return {
        "flagged": tp + fp,
        "rate": ratio(tp + fp, count),
        "tp": tp,
        "fp": fp,
        "fn": fn,
        "tn": tn,
        "precision": ratio(tp, tp + fp),
        "recall": ratio(tp, tp + fn),
        "f1": ratio(2 * tp, 2 * tp + fp + fn),
        "fpr": ratio(fp, fp + tn),
        "accuracy": ratio(tp + tn, count),
    }


def aggregate_category(key, name, runs):
    """Pool confusion counts, weighting time by rows. Never average percentages."""
    count = sum(r["count"] for r in runs)
    check(
        count and all(r["positives"] is not None for r in runs),
        "A category has incomplete labels.",
        409,
    )
    results = {}
    for mode in MODES:
        stats = [r["results"][mode] for r in runs]
        values = counted_metrics(
            *(sum(s[k] for s in stats) for k in ("tp", "fp", "tn", "fn"))
        )
        results[mode] = {
            **values,
            "ms": sum(r["count"] * r["results"][mode]["ms"] for r in runs) / count,
            "behavioral": sum(s["behavioral"] for s in stats),
            "rare": sum(s["rare"] for s in stats),
        }
    best = max((v["f1"] for v in results.values() if v["f1"] is not None), default=None)
    return {
        "key": key,
        "name": name,
        "count": count,
        "sources": len(runs),
        "training_rows": sum(r["count"] for r in runs if r["name"] in TRAINING_SOURCES),
        "positives": sum(r["positives"] for r in runs),
        "leaders": [m for m, v in results.items() if best and v["f1"] == best],
        "results": results,
    }
