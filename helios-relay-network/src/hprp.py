"""
Helios Power Routing Protocol — simplified gate checks (conceptual).

Power is not credited unless all gates pass for the candidate route.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from src import orbit as orbit_mod
from src.nodes import AphroditeRelay, GaiaReceiver, HeliosCollector, RectennaSite
from src.thermal import thermal_blocks_route


@dataclass
class Route:
    """A single Helios -> Aphrodite -> Gaia chain."""

    helios: HeliosCollector
    aphrodite: AphroditeRelay
    gaia: GaiaReceiver

    @property
    def route_id(self) -> str:
        return f"{self.helios.node_id}-{self.aphrodite.node_id}-{self.gaia.node_id}"


def check_hprp_gates(
    route: Route,
    config: dict[str, Any],
    *,
    emergency_channel_ok: bool,
    rectenna: RectennaSite | None = None,
) -> tuple[bool, str]:
    """
    Return (allowed, reason). All gates must pass for beam authorization.

    Gates: identity, route, geometry, receiver readiness, thermal, emergency.
    """
    max_ang = float(config["routing"]["max_link_angle_deg"])
    h, a, g = route.helios, route.aphrodite, route.gaia

    if not emergency_channel_ok:
        return False, "emergency_channel_blocked"

    for n in (h, a, g):
        if not n.online or not n.hprp_authenticated:
            return False, "identity_failed"

    if not orbit_mod.link_eligible(h.angle_deg, a.angle_deg, max_ang):
        return False, "geometry_mercury_venus"
    if not orbit_mod.link_eligible(a.angle_deg, g.angle_deg, max_ang):
        return False, "geometry_venus_earth"

    if a.receiver_overload:
        return False, "receiver_overload"
    if not g.beam_lock_ok:
        return False, "beam_lock_lost"

    for n in (h, a, g):
        st = n.thermal_state()
        if thermal_blocks_route(st):
            return False, f"thermal_block:{n.node_id}"

    if rectenna is not None and (not rectenna.online or not rectenna.ground_safe):
        return False, "ground_safety"

    return True, "ok"
