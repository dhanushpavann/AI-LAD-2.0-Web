[AI LAD 2.0](../../../README.md) / Event processing

# From events to incidents

These modules expose the time and context that surround a detection decision.

| File | What to trace |
| --- | --- |
| [event_time.py](event_time.py) | Parse an explicit timestamp, a JSON time field or a timestamp inside a log line. |
| [behavior.py](behavior.py) | Extract supported fields, check a change against recent history and link flagged events within a workspace. |

The [correlation tests](../../../tests/test_behavior.py) supply verdicts explicitly. They cover an account changing IP addresses, separate uploads, missing timestamps and the maximum time span of a group. The public code does not classify an event as anomalous.

[Model design](../../../docs/machine-learning.md) · [Source guide](../../../docs/source.md)
