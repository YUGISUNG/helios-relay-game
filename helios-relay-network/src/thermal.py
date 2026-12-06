"""Simplified thermal margin and color states."""

from __future__ import annotations

from typing import Any

from src.constants import (
    THERMAL_BLACK,
    THERMAL_GREEN,
    THERMAL_ORANGE,
    THERMAL_RED,
    THERMAL_YELLOW,
)


def thermal_state_from_margin(margin_percent: float, thermal_cfg: dict[str, Any]) -> str:
    """
    Map margin percent to a color band (simplified ladder).

    Black: no margin. Red: critically low (<= red_threshold, > 0).
    """
    if margin_percent <= 0:
        return THERMAL_BLACK
    ot = float(thermal_cfg["orange_threshold"])
    yt = float(thermal_cfg["yellow_threshold"])
    gt = float(thermal_cfg["green_threshold"])
    if margin_percent < ot:
        return THERMAL_RED
    if margin_percent < yt:
        return THERMAL_ORANGE
    if margin_percent < gt:
        return THERMAL_YELLOW
    return THERMAL_GREEN


def thermal_blocks_route(state: str) -> bool:
    """Red / Black nodes must not carry power in HPRP thermal gate."""
    return state in (THERMAL_RED, THERMAL_BLACK)


def thermal_margin_factor(path_margins: list[float]) -> float:
    """Routing score factor from 0..1 from minimum margin along the path."""
    if not path_margins:
        return 0.0
    return max(0.0, min(1.0, min(path_margins) / 100.0))


def apply_idle_recovery(margin: float, recovery_rate: float) -> float:
    """Increase margin during idle (no active power transfer on that node)."""
    return min(100.0, margin + recovery_rate)


def clamp_margin(margin: float) -> float:
    return max(0.0, min(100.0, margin))
