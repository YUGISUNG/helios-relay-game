from __future__ import annotations

import copy

from src.config_loader import load_config
from src.hprp import Route, check_hprp_gates
from src.nodes import build_constellation


def _cfg():
    c = copy.deepcopy(load_config())
    c["simulation_days"] = 1
    return c


def test_hprp_passes_when_geometry_ok():
    config = _cfg()
    fleet = build_constellation(config)
    h = fleet["helios"][0]
    a = fleet["aphrodite"][0]
    g = fleet["gaia"][0]
    # Force aligned geometry for this unit test
    h.angle_deg = a.angle_deg = g.angle_deg = 0.0
    r = Route(helios=h, aphrodite=a, gaia=g)
    ok, reason = check_hprp_gates(r, config, emergency_channel_ok=True, rectenna=None)
    assert ok and reason == "ok"


def test_hprp_fails_geometry():
    config = _cfg()
    fleet = build_constellation(config)
    h = fleet["helios"][0]
    a = fleet["aphrodite"][0]
    g = fleet["gaia"][0]
    h.angle_deg = 0.0
    a.angle_deg = 180.0
    g.angle_deg = 0.0
    r = Route(helios=h, aphrodite=a, gaia=g)
    ok, reason = check_hprp_gates(r, config, emergency_channel_ok=True, rectenna=None)
    assert not ok and reason.startswith("geometry_")


def test_hprp_fails_identity():
    config = _cfg()
    fleet = build_constellation(config)
    h = fleet["helios"][0]
    a = fleet["aphrodite"][0]
    g = fleet["gaia"][0]
    h.angle_deg = a.angle_deg = g.angle_deg = 0.0
    h.hprp_authenticated = False
    r = Route(helios=h, aphrodite=a, gaia=g)
    ok, reason = check_hprp_gates(r, config, emergency_channel_ok=True, rectenna=None)
    assert not ok and reason == "identity_failed"


def test_hprp_fails_emergency():
    config = _cfg()
    fleet = build_constellation(config)
    h = fleet["helios"][0]
    a = fleet["aphrodite"][0]
    g = fleet["gaia"][0]
    h.angle_deg = a.angle_deg = g.angle_deg = 0.0
    r = Route(helios=h, aphrodite=a, gaia=g)
    ok, _ = check_hprp_gates(r, config, emergency_channel_ok=False, rectenna=None)
    assert not ok


def test_hprp_fails_thermal_red():
    config = _cfg()
    fleet = build_constellation(config)
    h = fleet["helios"][0]
    a = fleet["aphrodite"][0]
    g = fleet["gaia"][0]
    h.angle_deg = a.angle_deg = g.angle_deg = 0.0
    h.thermal_margin_percent = 5.0
    r = Route(helios=h, aphrodite=a, gaia=g)
    ok, reason = check_hprp_gates(r, config, emergency_channel_ok=True, rectenna=None)
    assert not ok and "thermal_block" in reason
