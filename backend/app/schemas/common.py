"""Shared response helpers."""

from datetime import datetime, timezone


def to_utc_z(value: datetime) -> str:
    """Format a timestamp as UTC ISO-8601 with a Z suffix."""
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    else:
        value = value.astimezone(timezone.utc)
    return value.strftime("%Y-%m-%dT%H:%M:%SZ")
