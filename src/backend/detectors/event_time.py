"""Extract source times without changing messages passed to the detector."""

import json
import re
from datetime import datetime

ISO = re.compile(
    r"\b\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d(?:[.,]\d+)?(?:Z|[+-]\d\d:?\d\d)?"
)
APACHE = re.compile(r"\d{1,2}/[A-Za-z]{3}/\d{4}:\d\d:\d\d:\d\d [+-]\d{4}")


def parse_time(value):
    s = str(value or "").strip()
    try:
        if re.fullmatch(r"\d{10}(?:\.\d+)?|\d{13}|\d{16}|\d{19}", s):
            return float(s) / 10 ** max(0, len(s.split(".")[0]) - 10)
        if re.fullmatch(r"\d{4}-\d\d-\d\d", s):
            return datetime.fromisoformat(s).timestamp()
        match = ISO.search(s)
        if match:
            return datetime.fromisoformat(match[0].replace(",", ".")).timestamp()
        match = APACHE.search(s)
        if match:
            return datetime.strptime(match[0], "%d/%b/%Y:%H:%M:%S %z").timestamp()
        if len(s) < 100:
            for fmt in (
                "%a %b %d %H:%M:%S %Y",
                "%Y/%m/%d %H:%M:%S",
                "%m/%d/%Y %H:%M:%S",
                "%Y%m%d-%H:%M:%S:%f",
            ):
                try:
                    return datetime.strptime(s.strip("[]"), fmt).timestamp()
                except ValueError:
                    pass
    except (ValueError, OverflowError, OSError):
        pass
    return None


def event_time(line, stamp):
    if stamp:
        ts = parse_time(stamp)
        if ts is not None:
            return ts
    if line.startswith("{"):
        try:
            obj = json.loads(line)
        except (ValueError, RecursionError):
            obj = {}
        for src in (obj, obj.get("meta")):
            if isinstance(src, dict):
                for key in (
                    "@timestamp",
                    "timestamp",
                    "event_time",
                    "time",
                    "ts",
                    "dt",
                    "eventTime",
                ):
                    if key in src:
                        ts = parse_time(src[key])
                        if ts is not None:
                            return ts
    return parse_time(line[:180])
