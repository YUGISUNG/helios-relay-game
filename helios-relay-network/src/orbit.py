"""Simplified circular heliocentric orbit model (coplanar placeholder)."""

from __future__ import annotations


def angular_speed_deg_per_hour(orbital_period_days: float) -> float:
    """Degrees per hour for a full 360 deg orbit in orbital_period_days."""
    hours = orbital_period_days * 24.0
    return 360.0 / hours


def normalize_angle_deg(angle_deg: float) -> float:
    """Wrap angle to [0, 360)."""
    a = angle_deg % 360.0
    return a + 360.0 if a < 0 else a


def angular_separation_deg(angle_a_deg: float, angle_b_deg: float) -> float:
    """Smallest separation between two headings on a circle (0..180]."""
    d = abs(normalize_angle_deg(angle_a_deg) - normalize_angle_deg(angle_b_deg))
    if d > 180.0:
        d = 360.0 - d
    return d


def advance_angle_deg(angle_deg: float, orbital_period_days: float, dt_hours: float) -> float:
    """Propagate angle by dt_hours for a circular orbit."""
    w = angular_speed_deg_per_hour(orbital_period_days)
    return normalize_angle_deg(angle_deg + w * dt_hours)


def link_eligible(
    angle_from_deg: float,
    angle_to_deg: float,
    max_link_angle_deg: float,
) -> bool:
    """Placeholder: link OK if angular separation <= max_link_angle_deg."""
    return angular_separation_deg(angle_from_deg, angle_to_deg) <= max_link_angle_deg


def geometry_leg_quality(separation_deg: float, max_link_angle_deg: float) -> float:
    """
    Unitless quality in [0, 1]: 1 at co-alignment, 0 at max link angle.

    Zero if separation exceeds the link cone (ineligible leg).
    """
    if separation_deg > max_link_angle_deg:
        return 0.0
    if max_link_angle_deg <= 0:
        return 0.0
    return max(0.0, 1.0 - separation_deg / max_link_angle_deg)
