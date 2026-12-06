"""Route enumeration, scoring, and selection."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from src import orbit as orbit_mod
from src.hprp import Route, check_hprp_gates
from src.nodes import AphroditeRelay, GaiaReceiver, HeliosCollector, RectennaSite
from src.power import calculate_full_power_chain
from src.thermal import thermal_margin_factor


@dataclass
class ScoredRoute:
    route: Route
    route_id: str
    score: float
    orbit_power_kw: float
    ground_power_kw: float
    geometry_quality: float
    sep_mercury_venus_deg: float
    sep_venus_earth_deg: float


def nominal_chain_delivery_kw(config: dict[str, Any]) -> tuple[float, float]:
    """Nominal orbit and ground power (kW) for one representative string."""
    return _nominal_powers(config)


def _nominal_powers(config: dict[str, Any]) -> tuple[float, float]:
    chain = calculate_full_power_chain(config)
    orb = float(chain["gaia"]["delivered_orbit_power_kw"])
    gnd = float(chain["ground"]["delivered_ground_power_kw"])
    if int(config["constellation"].get("ground_site_count", 0)) < 1:
        gnd = 0.0
    return orb, gnd


def score_route(
    route: Route,
    config: dict[str, Any],
    *,
    nominal_orbit_kw: float,
    nominal_ground_kw: float,
    reliability_factor: float = 1.0,
) -> ScoredRoute:
    """Score using geometry, thermal margin, and nominal power (conceptual)."""
    max_ang = float(config["routing"]["max_link_angle_deg"])
    h, a, g = route.helios, route.aphrodite, route.gaia
    s1 = orbit_mod.angular_separation_deg(h.angle_deg, a.angle_deg)
    s2 = orbit_mod.angular_separation_deg(a.angle_deg, g.angle_deg)
    q1 = orbit_mod.geometry_leg_quality(s1, max_ang)
    q2 = orbit_mod.geometry_leg_quality(s2, max_ang)
    geom = q1 * q2

    margins = [h.thermal_margin_percent, a.thermal_margin_percent, g.thermal_margin_percent]
    tfac = thermal_margin_factor(margins)

    orbit_power_kw = nominal_orbit_kw * geom
    ground_power_kw = nominal_ground_kw * geom
    score = orbit_power_kw * tfac * reliability_factor

    return ScoredRoute(
        route=route,
        route_id=route.route_id,
        score=score,
        orbit_power_kw=orbit_power_kw,
        ground_power_kw=ground_power_kw,
        geometry_quality=geom,
        sep_mercury_venus_deg=s1,
        sep_venus_earth_deg=s2,
    )


def enumerate_routes(
    helios: list[HeliosCollector],
    aphrodite: list[AphroditeRelay],
    gaia: list[GaiaReceiver],
) -> list[Route]:
    out: list[Route] = []
    for h in helios:
        for a in aphrodite:
            for g in gaia:
                out.append(Route(helios=h, aphrodite=a, gaia=g))
    return out


def select_best_route(
    routes: list[Route],
    config: dict[str, Any],
    *,
    emergency_channel_ok: bool,
    rectenna: RectennaSite | None = None,
    nominal_orbit_kw: float | None = None,
    nominal_ground_kw: float | None = None,
) -> ScoredRoute | None:
    """Pick highest-scoring route that passes HPRP gates."""
    if nominal_orbit_kw is None or nominal_ground_kw is None:
        nominal_orbit_kw, nominal_ground_kw = _nominal_powers(config)

    best: ScoredRoute | None = None
    for r in routes:
        ok, _ = check_hprp_gates(r, config, emergency_channel_ok=emergency_channel_ok, rectenna=rectenna)
        if not ok:
            continue
        max_ang = float(config["routing"]["max_link_angle_deg"])
        s1 = orbit_mod.angular_separation_deg(r.helios.angle_deg, r.aphrodite.angle_deg)
        s2 = orbit_mod.angular_separation_deg(r.aphrodite.angle_deg, r.gaia.angle_deg)
        if s1 > max_ang or s2 > max_ang:
            continue

        sr = score_route(
            r,
            config,
            nominal_orbit_kw=nominal_orbit_kw,
            nominal_ground_kw=nominal_ground_kw,
        )
        if best is None or sr.score > best.score:
            best = sr
    return best
