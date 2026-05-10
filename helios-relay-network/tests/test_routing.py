from __future__ import annotations

import copy

from src.config_loader import load_config
from src.nodes import build_constellation
from src.routing import enumerate_routes, select_best_route


def test_select_best_prefers_aligned_route():
    config = copy.deepcopy(load_config())
    fleet = build_constellation(config)
    for h in fleet["helios"]:
        h.angle_deg = 0.0
    for a in fleet["aphrodite"]:
        a.angle_deg = 0.0
    for g in fleet["gaia"]:
        g.angle_deg = 0.0
    routes = enumerate_routes(fleet["helios"], fleet["aphrodite"], fleet["gaia"])
    best = select_best_route(
        routes,
        config,
        emergency_channel_ok=True,
        rectenna=fleet["rectennas"][0] if fleet["rectennas"] else None,
    )
    assert best is not None
    assert best.geometry_quality == 1.0


def test_no_route_when_all_geometry_bad():
    config = copy.deepcopy(load_config())
    fleet = build_constellation(config)
    for h in fleet["helios"]:
        h.angle_deg = 0.0
    for a in fleet["aphrodite"]:
        a.angle_deg = 180.0
    for g in fleet["gaia"]:
        g.angle_deg = 0.0
    routes = enumerate_routes(fleet["helios"], fleet["aphrodite"], fleet["gaia"])
    best = select_best_route(routes, config, emergency_channel_ok=True, rectenna=None)
    assert best is None
