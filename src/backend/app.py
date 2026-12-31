"""The FastAPI routes serving the compiled interface and its favicon."""

import base64
import hashlib
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, Response
from fastapi.responses import FileResponse

ROOT = Path(__file__).resolve().parents[2]
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@lru_cache(maxsize=1)
def _bundle(path, mtime_ns):
    # The standalone UI contains one inline script. Permit only that build.
    data = path.read_bytes()
    script = data.partition(b"<script>")[2].partition(b"</script>")[0]
    digest = base64.b64encode(
        hashlib.sha256(script.replace(b"\r\n", b"\n")).digest()
    ).decode()
    policy = (
        f"default-src 'none'; script-src 'sha256-{digest}'; style-src 'self' 'unsafe-inline'; "
        "worker-src blob:; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self' http: https:; "
        "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'"
    )
    return data, policy


@app.get("/")
def home():
    path = ROOT / "AI LAD 2.0.html"
    data, policy = _bundle(path, path.stat().st_mtime_ns)
    return Response(
        data, media_type="text/html", headers={"Content-Security-Policy": policy}
    )


@app.get("/favicon.ico")
def icon():
    return FileResponse(ROOT / "assets/favicon.svg", media_type="image/svg+xml")
