"""Boundaries for real extraction, event time and incident correlation."""

import pytest

from src.backend.detectors.behavior import Fields, change, extract, linked_incident
from src.backend.detectors.event_time import event_time


@pytest.mark.parametrize(
    "stamp",
    [
        "2024-01-01T00:00:00Z",
        "01/Jan/2024:00:00:00 +0000",
        "1704067200",
        "1704067200000",
        "1704067200000000",
    ],
)
def test_equivalent_timestamps(stamp):
    assert event_time("original message", stamp) == 1704067200


def test_event_context():
    line = '{"message":"Login failed", "username":"Kai", "timestamp":1704067200}'
    facts = extract(line, Fields(ip="192.0.2.8"), "")
    assert (facts["auth"], facts["user"], facts["ip"]) == (
        "failure",
        "kai",
        "192.0.2.8",
    )
    assert event_time(line, None) == 1704067200
    assert event_time("no timestamp", None) is None


def test_stable_history_changes():
    profile = {}
    for _ in range(23):
        assert not change(profile, "host", "alpha", 5)
    assert change(profile, "host", "bravo", 5)
    assert not change(profile, "host", "bravo", 5)
    assert len(profile["host"]) == 20


@pytest.mark.parametrize(("now", "expected"), [(1800, 1), (1801, 5), (1499, 5)])
def test_incident_boundaries(now, expected):
    previous = {"first_at": 0, "last_at": 1500, "incident_id": 1}
    assert linked_incident({"id": 5, "event_ts": now}, "event", previous) == expected


def test_account_can_span_ips_but_not_batches():
    from src.backend.detectors.behavior import incident_context

    record = {
        "raw": "login failed user=sam",
        "ip": "192.0.2.8",
        "fields": None,
        "event_ts": 0,
        "source": "ssh",
        "stream_key": "",
        "batch": "first",
    }
    key, kind, actor, clock = incident_context(record, None)
    assert (kind, actor, clock) == ("Authentication", "Account · sam", "event")
    assert key == incident_context(dict(record, ip="192.0.2.9"), None)[0]
    assert key != incident_context(dict(record, batch="second"), None)[0]


@pytest.mark.parametrize(("gap", "expected"), [(64, 1), (65, 80)])
def test_undated_file_uses_source_positions(gap, expected):
    previous = {"id": 15, "incident_id": 1}
    positions = {1: 1, 15: 6, 80: 6 + gap}
    assert linked_incident({"id": 80}, "order", previous, positions) == expected
