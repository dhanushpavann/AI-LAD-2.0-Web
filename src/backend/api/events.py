"""Validate event metadata and ordered import windows before processing."""

from typing import Literal

from fastapi import HTTPException
from pydantic import BaseModel, Field

from ..detectors.behavior import Fields

Demo = Literal["Windows", "OpenSSH", "Apache"]


class Entry(BaseModel):
    demo: Demo | None = None
    epoch: int | None = None
    workspace: int | None = None
    batch: str | None = Field(default=None, min_length=1, max_length=64)
    stamps: list[str | None] | None = Field(default=None, max_length=5000)
    fields: list[Fields | None] | None = Field(default=None, max_length=5000)
    stream_key: str = Field(default="", max_length=128)
    prepared: str | None = Field(default=None, max_length=64)
    offset: int = Field(default=0, ge=0, le=50000)
    source: str = Field(min_length=1, max_length=180)
    lines: list[str] = Field(min_length=1, max_length=5000)


class ReplayBatch(BaseModel):
    workspace: int
    epoch: int
    batch: str = Field(min_length=1, max_length=64)
    lines: list[str] = Field(min_length=1, max_length=50000)


def check(ok, msg, status=400):
    if not ok:
        raise HTTPException(status, msg)
