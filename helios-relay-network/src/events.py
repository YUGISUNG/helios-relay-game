"""Event records for CSV logging."""

from __future__ import annotations

from typing import Any


def make_event(
    *,
    timestamp_step: int,
    sim_day: int,
    sim_hour: int,
    event_type: str,
    route_id: str = "",
    source_node: str = "",
    relay_node: str = "",
    receiver_node: str = "",
    ground_site: str = "",
    message: str = "",
    severity: str = "info",
) -> dict[str, Any]:
    return {
        "timestamp_step": timestamp_step,
        "sim_day": sim_day,
        "sim_hour": sim_hour,
        "event_type": event_type,
        "route_id": route_id,
        "source_node": source_node,
        "relay_node": relay_node,
        "receiver_node": receiver_node,
        "ground_site": ground_site,
        "message": message,
        "severity": severity,
    }
