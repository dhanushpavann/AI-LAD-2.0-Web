"""Stream selected evidence to CSV or JSON without buffering a whole table."""

import csv
import io
import json
from itertools import chain

from .events import check


def safe_cell(value):
    if isinstance(value, str) and value.lstrip().startswith(("=", "+", "-", "@")):
        return "'" + value
    return value


def _write_table(out, title, records, fmt, period):
    # Encode one row at a time, preserving column order and spreadsheet safety.
    data = iter(records)
    first = next(data, None)
    check(first is not None, "No records match these filters.")
    if fmt == "CSV":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(first.keys())
        out.write(buf.getvalue().encode("utf-8-sig"))
        for row in chain([first], data):
            buf.seek(0)
            buf.truncate(0)
            writer.writerow(map(safe_cell, row.values()))
            out.write(buf.getvalue().encode())
    else:
        header = json.dumps({"title": title, "period": period}, ensure_ascii=False)
        out.write((header[:-1] + ', "records": [').encode())
        for i, row in enumerate(chain([first], data)):
            if i:
                out.write(b",")
            out.write(json.dumps(row, ensure_ascii=False).encode())
        out.write(b"]}")
