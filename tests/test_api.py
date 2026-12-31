"""Regression checks for the public interface, metrics and data formats."""

import pytest


def test_category_pooling_uses_counts_and_handles_missing_negatives():
    from src.backend.api import performance as perf

    def sample(name, tp, fp, tn, fn, ms):
        result = dict(
            **perf.counted_metrics(tp, fp, tn, fn), ms=ms, rare=0, behavioral=1
        )
        return dict(
            name=name,
            count=tp + fp + tn + fn,
            positives=tp + fn,
            results=dict.fromkeys(perf.MODES, result),
        )

    runs = [sample("Android", 1, 0, 0, 0, 20), sample("other", 1, 2, 4, 2, 2)]
    category = perf.aggregate_category("system", "Operating System Logs", runs)
    assert category["count"] == 10 and category["training_rows"] == 1
    assert category["leaders"] == list(perf.MODES)
    for r in category["results"].values():
        assert r["precision"] == r["recall"] == r["f1"] == 0.5
        assert r["accuracy"] == 0.6 and r["fpr"] == pytest.approx(1 / 3)
        assert r["ms"] == 3.8 and r["behavioral"] == 2
    assert perf.counted_metrics(1, 0, 0, 0)["fpr"] is None
    empty = perf.aggregate_category("x", "x", [sample("x", 0, 0, 2, 0, 1)])
    assert empty["leaders"] == [] and empty["results"]["advanced"]["recall"] is None


def test_table_exports():
    import csv
    import io
    import json

    from src.backend.api.reports import _write_table

    records = [{"message": "=1+2"}, {"message": "quoted, text"}]
    output = io.BytesIO()
    _write_table(output, "Audit", iter(records), "CSV", "All")
    table = list(csv.DictReader(io.StringIO(output.getvalue().decode("utf-8-sig"))))
    assert table[0]["message"] == "'=1+2"
    assert table[1] == records[1]
    output = io.BytesIO()
    _write_table(output, "Audit", iter(records), "JSON", "All")
    assert json.loads(output.getvalue())["records"] == records


def test_public_routes_serve_only_the_client(tmp_path, monkeypatch):
    import base64
    import hashlib
    from fastapi.testclient import TestClient
    from src.backend import app

    script = b"void 0"
    markup = b"<script>" + script + b"</script>"
    (tmp_path / "AI LAD 2.0.html").write_bytes(markup)
    monkeypatch.setattr(app, "ROOT", tmp_path)
    with TestClient(app.app) as client:
        response = client.get("/")
        assert response.status_code == 200 and response.content == markup
        expected = base64.b64encode(hashlib.sha256(script).digest()).decode()
        assert f"'sha256-{expected}'" in response.headers["Content-Security-Policy"]
        assert client.post("/api/ingest", json={}).status_code == 404


def test_import_metadata_and_window_constraints():
    from pydantic import ValidationError
    from src.backend.api.events import Entry, ReplayBatch

    entry = Entry(source="test", lines=["ready"], fields=[{"user": "sam"}])
    assert entry.fields[0].user == "sam"
    with pytest.raises(ValidationError):
        Entry(source="test", lines=["ready"], fields=[{"label": 1}])
    with pytest.raises(ValidationError):
        ReplayBatch(workspace=1, epoch=1, batch="group", lines=[])


def test_unlabeled_metrics_and_missing_classes():
    from src.backend.api.performance import metrics

    assert metrics([True, False], None) == {"flagged": 1, "rate": 0.5}
    result = metrics([False, False], [False, False])
    assert result["precision"] is None and result["recall"] is None
    assert result["fpr"] == 0
