from __future__ import annotations

import math

from src.orbit import (
    advance_angle_deg,
    angular_separation_deg,
    angular_speed_deg_per_hour,
    geometry_leg_quality,
    link_eligible,
    normalize_angle_deg,
)


def test_angular_speed_one_day_orbit():
    w = angular_speed_deg_per_hour(1.0)
    assert math.isclose(w, 15.0)


def test_normalize_angle():
    assert math.isclose(normalize_angle_deg(-10.0), 350.0)


def test_angular_separation_wrap():
    assert math.isclose(angular_separation_deg(350.0, 10.0), 20.0)


def test_advance_angle():
    a = advance_angle_deg(0.0, 1.0, 24.0)
    assert math.isclose(a, 0.0) or math.isclose(a, 360.0)


def test_link_eligible_and_quality():
    assert link_eligible(0.0, 10.0, 45.0) is True
    assert link_eligible(0.0, 90.0, 45.0) is False
    assert geometry_leg_quality(0.0, 45.0) == 1.0
    assert math.isclose(geometry_leg_quality(22.5, 45.0), 0.5)
