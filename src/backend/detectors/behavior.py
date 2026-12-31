"""Extract structured fields and group alerts that already have verdicts."""

import hashlib
import json
import re
from ipaddress import ip_address

from pydantic import BaseModel, ConfigDict

from .event_time import APACHE, ISO


class Fields(BaseModel):
    """Optional CSV sidecar. No target labels or computed features are accepted."""

    model_config = ConfigDict(extra="forbid", str_max_length=256)
    user: str = ""
    ip: str = ""
    host: str = ""
    country: str = ""
    action: str = ""
    outcome: str = ""
    size: str = ""
    path: str = ""


ALIASES = {
    "user": "user username user_name userid user_id user.name account principal actor",
    "ip": "source_ip src_ip srcip client_ip remote_addr source.ip ip_address ip",
    "host": "hostname host.name host device server node",
    "country": "country source.geo.country_iso_code country_code src_country",
    "action": "event.action event_type action operation",
    "outcome": "event.outcome outcome result status",
    "size": "bytes_sent bytes_out transfer_bytes bytes_transferred network.bytes bytes",
    "path": "file.path file_path filepath path",
}
USER = re.compile(
    r"\b(?:user(?:name|_id)?|account|principal)\s*[=:]\s*['\"]?([\w@.\\-]+)|\b(?:password|publickey|authentication failed|failed login|login failed|login successful|successful login|login succeeded) for (?:invalid user |user )?['\"]?([\w@.\\-]+)",
    re.IGNORECASE,
)
COUNTRY = re.compile(r"\b(?:country|country_code)\s*[=:]\s*([a-z]{2})\b", re.IGNORECASE)
BYTES = re.compile(
    r"\b(?:bytes(?:_sent|_out|_transferred)?|transfer_bytes)\s*[=:]\s*(\d{1,18})\b",
    re.IGNORECASE,
)
PATH = re.compile(
    r"\b(?:path|file|file_path)\s*[=:]\s*['\"]?([^\s'\"]{1,256})", re.IGNORECASE
)
HOST = re.compile(
    r"\b(?:host|hostname|device|server)\s*[=:]\s*([\w.-]+)", re.IGNORECASE
)
AUTH = re.compile(
    r"\b(?:log[ -]?(?:in|on)|sign[ -]?in|auth(?:entication)?|password|accepted publickey|logged in)\b"
)
FAILED = re.compile(
    r"\b(?:fail(?:s|ed|ure)?|denied|invalid|rejected|unsuccessful|incorrect|bad password)\b"
)
SUCCESS = re.compile(
    r"\b(?:success(?:ful(?:ly)?)?|succeeded|accepted|logged in|granted|ok)\b"
)
FILE = re.compile(r"\b(?:read|access(?:ed)?|open(?:ed)?|download(?:ed)?|write|wrote)\b")


def pick(record, aliases, limit=256):
    for key in aliases.split():
        value = record.get(key)
        if value is None and "." in key:
            value = record
            for part in key.split("."):
                value = value.get(part) if isinstance(value, dict) else None
        if isinstance(value, (str, int)) and str(value).strip():
            return str(value).strip()[:limit]
    return ""


def extract(line, fields, ip):
    data = fields.model_dump(exclude_defaults=True) if fields else {}
    message = line
    if line.startswith("{"):
        try:
            obj = json.loads(line)
        except (ValueError, RecursionError):
            obj = None
        if isinstance(obj, dict):
            obj = {k.lower(): v for k, v in obj.items()}
            for name, aliases in ALIASES.items():
                if not data.get(name):
                    data[name] = pick(obj, aliases)
            message = pick(obj, "message msg content log", 65536) or line

    def get(name, pattern):
        if data.get(name):
            return data[name].strip()
        match = pattern.search(message)
        return match[match.lastindex][:256] if match else ""

    if data.get("ip"):
        try:
            ip = str(ip_address(data["ip"].strip()))
        except ValueError:
            pass
    user = get("user", USER).casefold()
    if user in {"unknown", "none", "null", "n/a", "-", "anonymous"}:
        user = ""
    text = (
        " ".join([message, data.get("action", ""), data.get("outcome", "")])
        .casefold()
        .replace("_", " ")
    )
    auth = ""
    if AUTH.search(text) and not re.search(
        r"\b(?:no|zero|0) (?:failed|failures?)\b", text
    ):
        if FAILED.search(text):
            auth = "failure"
        elif SUCCESS.search(text):
            auth = "success"
    size = get("size", BYTES)
    path = get("path", PATH).replace("\\", "/").split("?")[0]
    directory = path.rpartition("/")[0] if FILE.search(text) else ""
    return {
        "user": user,
        "ip": ip,
        "host": get("host", HOST).casefold(),
        "auth": auth,
        "country": get("country", COUNTRY).upper(),
        "size": int(size) if re.fullmatch(r"[0-9]{1,18}", size) else 0,
        "directory": directory,
        "message": message,
        "action": data.get("action", ""),
        "outcome": data.get("outcome", ""),
    }


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def change(profile, key, value, minimum):
    """Require a stable pattern. Keep only the last 20 observations."""
    if not value:
        return False
    seen = profile.setdefault(key, [])
    unusual = len(seen) >= minimum and len(set(seen)) <= 2 and value not in seen
    seen.append(value)
    del seen[:-20]
    return unusual


def incident_context(e, facts):
    if facts is None:
        # Existing rows receive links only. Never run a detector during migration.
        try:
            fields = Fields.model_validate_json(e["fields"]) if e["fields"] else None
        except ValueError:
            fields = None
        facts = extract(e["raw"] or "", fields, e["ip"] or "")
    user, ip, host = facts["user"], facts["ip"], facts["host"]
    # Account-based sign-ins can span IPs. Avoid merging unaffiliated failures
    # when there is no identity by requiring the same message template.
    if facts["auth"] and (user or ip):
        kind = "Authentication"
        identity = ("Account", user) if user else ("IP", ip)
        family = (kind, identity)
    else:
        kind = e["behavior_kind"] or e["keyword"] or "Anomaly"
        identity = next(
            ((k, v) for k, v in (("IP", ip), ("Account", user), ("Host", host)) if v),
            ("Source", e["source"]),
        )
        text = ISO.sub("", facts["message"])
        text = APACHE.sub("", text)
        text = re.sub(r"(?<=\w)\[\d+\](?=:)", "", text)
        text = re.sub(
            r"\b(pid|request_id|trace_id)[=:][\w.-]+", r"\1", text, flags=re.IGNORECASE
        )
        template = " ".join(text.casefold().split())
        family = (user, ip, host, facts["action"], facts["outcome"], template)
    clock = (
        "event"
        if e["event_ts"] is not None
        else "order"
        if e["batch"] is not None
        else "arrival"
    )
    key = digest(
        json.dumps([e["source"], e["stream_key"] or "", e["batch"], clock, family])
    )
    return key, kind, " · ".join(identity), clock


def linked_incident(e, clock, prev, positions=None):
    """Use the in-memory path for alerts from the same source and workspace."""
    linked = False
    if prev:
        if clock == "order":
            if positions is None:
                raise ValueError(
                    "Supply positions within this import for undated events."
                )

            def within(start, limit):
                return (
                    start in positions
                    and positions[e["id"]] - positions[start] <= limit
                )

            linked = within(prev["id"], 64) and within(prev["incident_id"], 512)
        else:
            now = e["event_ts"] if clock == "event" else e["ts"]
            linked = (
                0 <= now - prev["last_at"] <= 300
                and 0 <= now - prev["first_at"] <= 1800
            )
    return prev["incident_id"] if linked else e["id"]
