"""Time-stepped simulation: orbits, HPRP, routing, power, thermal, failures."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from src import reporting
from src.run_visualization import write_simulation_visualizations
from src.events import make_event
from src.hprp import check_hprp_gates
from src.nodes import (
    AphroditeRelay,
    GaiaReceiver,
    HeliosCollector,
    RectennaSite,
    build_constellation,
)
from src.routing import (
    ScoredRoute,
    enumerate_routes,
    nominal_chain_delivery_kw,
    score_route,
    select_best_route,
)
from src.thermal import apply_idle_recovery


def _apply_scheduled_failures(
    step: int,
    fleet: dict[str, Any],
    config: dict[str, Any],
    sim: dict[str, Any],
    events: list[dict[str, Any]],
    *,
    sim_day: int,
    sim_hour: int,
) -> None:
    raw = config.get("failures") or {}
    schedule = raw.get("schedule") or []
    for item in schedule:
        if int(item.get("at_step", -1)) != step:
            continue
        ftype = str(item.get("type", ""))
        idx = int(item.get("index", 0))
        msg = f"injected:{ftype}"
        if ftype == "helios_overheat":
            fleet["helios"][idx].safe_mode = True
            fleet["helios"][idx].thermal_margin_percent = 0.0
        elif ftype == "aphrodite_overload":
            fleet["aphrodite"][idx].receiver_overload = True
        elif ftype == "gaia_beam_lock":
            fleet["gaia"][idx].beam_lock_ok = False
        elif ftype == "ground_safety":
            fleet["rectennas"][idx].ground_safe = False
        elif ftype == "comm_loss":
            kind = str(item.get("kind", "helios"))
            fleet[kind][idx].hprp_authenticated = False
        elif ftype == "emergency_channel_loss":
            sim["emergency_channel_ok"] = False
        else:
            msg = f"unknown_failure_type:{ftype}"
        events.append(
            make_event(
                timestamp_step=step,
                sim_day=sim_day,
                sim_hour=sim_hour,
                event_type="FAULT",
                message=msg,
                severity="error",
            )
        )


def _idle_recovery_all(
    fleet: dict[str, Any],
    config: dict[str, Any],
    active: ScoredRoute | None,
    orbit_kw: float,
    tcfg: dict[str, Any],
) -> None:
    rec = float(tcfg.get("idle_recovery_percent_per_hour", 3.0))
    active_ids: set[str] = set()
    if active is not None and orbit_kw > 0:
        active_ids = {
            active.route.helios.node_id,
            active.route.aphrodite.node_id,
            active.route.gaia.node_id,
        }
    for h in fleet["helios"]:
        if h.node_id not in active_ids:
            h.thermal_margin_percent = apply_idle_recovery(h.thermal_margin_percent, rec)
    for a in fleet["aphrodite"]:
        if a.node_id not in active_ids:
            a.thermal_margin_percent = apply_idle_recovery(a.thermal_margin_percent, rec)
    for g in fleet["gaia"]:
        if g.node_id not in active_ids:
            g.thermal_margin_percent = apply_idle_recovery(g.thermal_margin_percent, rec)


def _apply_active_drains(
    fleet: dict[str, Any],
    active: ScoredRoute,
    config: dict[str, Any],
) -> None:
    tcfg = config["thermal"]
    h_tx = float(tcfg.get("helios_transmit_drain_percent_per_hour", 2.0))
    a_rx = float(tcfg.get("aphrodite_receive_drain_percent_per_hour", 1.5))
    a_tx = float(tcfg.get("aphrodite_transmit_drain_percent_per_hour", 1.5))
    g_rx = float(tcfg.get("gaia_receive_drain_percent_per_hour", 1.0))
    active.route.helios.apply_transmit_thermal(h_tx)
    active.route.aphrodite.apply_receive_transmit_thermal(a_rx, a_tx)
    active.route.gaia.apply_receive_thermal(g_rx)


def run_simulation(
    config: dict[str, Any],
    *,
    outputs_dir: Path | None = None,
) -> dict[str, Any]:
    """
    Run full duration from config. Writes CSVs and summary_report when outputs_dir set.

    Returns aggregate stats for testing and reporting.
    """
    dt_h = float(config["time_step_hours"])
    days = int(config["simulation_days"])
    total_steps = int(days * 24 / dt_h) if dt_h > 0 else 0

    fleet = build_constellation(config)
    helios: list[HeliosCollector] = fleet["helios"]
    aph: list[AphroditeRelay] = fleet["aphrodite"]
    gaia: list[GaiaReceiver] = fleet["gaia"]
    rectennas: list[RectennaSite] = fleet["rectennas"]
    rectenna = rectennas[0] if rectennas else None

    routes = enumerate_routes(helios, aph, gaia)
    sim_state: dict[str, Any] = {"emergency_channel_ok": True}

    events: list[dict[str, Any]] = []
    power_rows: list[dict[str, Any]] = []

    prev_route_id: str | None = None
    handoffs = 0  # counted when switching from one non-empty route to another
    active_scored: ScoredRoute | None = None
    energy_orbit_kwh = 0.0
    energy_ground_kwh = 0.0
    route_energy: dict[str, float] = {}

    for step in range(total_steps):
        sim_hour = int((step * dt_h) % 24)
        sim_day = int(step * dt_h // 24)

        _apply_scheduled_failures(
            step, fleet, config, sim_state, events, sim_day=sim_day, sim_hour=sim_hour
        )

        for h in helios:
            h.advance_orbit(dt_h)
        for a in aph:
            a.advance_orbit(dt_h)
        for g in gaia:
            g.advance_orbit(dt_h)

        best = select_best_route(
            routes,
            config,
            emergency_channel_ok=bool(sim_state["emergency_channel_ok"]),
            rectenna=rectenna,
        )

        stick = float(config["routing"].get("stickiness_factor", 0.98))
        frac = float(config["routing"].get("stickiness_min_orbit_power_fraction", 0.85))
        chosen: ScoredRoute | None = best
        if active_scored is not None:
            ok_stay, _ = check_hprp_gates(
                active_scored.route,
                config,
                emergency_channel_ok=bool(sim_state["emergency_channel_ok"]),
                rectenna=rectenna,
            )
            if ok_stay:
                n_o, n_g = nominal_chain_delivery_kw(config)
                refreshed = score_route(
                    active_scored.route,
                    config,
                    nominal_orbit_kw=n_o,
                    nominal_ground_kw=n_g,
                )
                keep = False
                if best is None:
                    keep = True
                elif refreshed.score >= best.score * stick:
                    keep = True
                elif best.orbit_power_kw <= 1e-9:
                    keep = True
                elif refreshed.orbit_power_kw >= best.orbit_power_kw * frac:
                    keep = True
                if keep:
                    chosen = refreshed

        orbit_kw = 0.0
        ground_kw = 0.0
        active_route_id = ""
        score = 0.0
        h_id = a_id = g_id = ""

        if chosen is not None:
            ok, reason = check_hprp_gates(
                chosen.route,
                config,
                emergency_channel_ok=bool(sim_state["emergency_channel_ok"]),
                rectenna=rectenna,
            )
            if ok:
                orbit_kw = chosen.orbit_power_kw
                if rectenna is not None and rectenna.online and rectenna.ground_safe:
                    ground_kw = chosen.ground_power_kw
                active_route_id = chosen.route_id
                score = chosen.score
                h_id = chosen.route.helios.node_id
                a_id = chosen.route.aphrodite.node_id
                g_id = chosen.route.gaia.node_id
                active_scored = chosen
            else:
                events.append(
                    make_event(
                        timestamp_step=step,
                        sim_day=sim_day,
                        sim_hour=sim_hour,
                        event_type="HPRP_DENY",
                        route_id=chosen.route_id,
                        message=reason,
                        severity="warn",
                    )
                )
                active_scored = None
        else:
            active_scored = None

        curr_route_id = active_route_id or None
        if curr_route_id != prev_route_id:
            if curr_route_id and prev_route_id and curr_route_id != prev_route_id:
                handoffs += 1
                events.append(
                    make_event(
                        timestamp_step=step,
                        sim_day=sim_day,
                        sim_hour=sim_hour,
                        event_type="HANDOFF",
                        route_id=curr_route_id,
                        source_node=h_id,
                        relay_node=a_id,
                        receiver_node=g_id,
                        message=f"from:{prev_route_id}",
                        severity="info",
                    )
                )
            elif curr_route_id and not prev_route_id:
                events.append(
                    make_event(
                        timestamp_step=step,
                        sim_day=sim_day,
                        sim_hour=sim_hour,
                        event_type="ROUTE_START",
                        route_id=curr_route_id,
                        source_node=h_id,
                        relay_node=a_id,
                        receiver_node=g_id,
                        severity="info",
                    )
                )
            elif prev_route_id and not curr_route_id:
                events.append(
                    make_event(
                        timestamp_step=step,
                        sim_day=sim_day,
                        sim_hour=sim_hour,
                        event_type="ROUTE_END",
                        route_id=prev_route_id,
                        message="no_valid_route_or_hprp_denied",
                        severity="warn",
                    )
                )
        prev_route_id = curr_route_id

        energy_orbit_kwh += orbit_kw * dt_h
        energy_ground_kwh += ground_kw * dt_h
        if active_route_id:
            route_energy[active_route_id] = route_energy.get(active_route_id, 0.0) + orbit_kw * dt_h

        power_rows.append(
            {
                "timestamp_step": step,
                "sim_day": sim_day,
                "sim_hour": sim_hour,
                "active_route_id": active_route_id,
                "helios_node": h_id,
                "aphrodite_node": a_id,
                "gaia_node": g_id,
                "orbit_power_kw": orbit_kw,
                "ground_power_kw": ground_kw,
                "route_score": score,
            }
        )

        active_sr = best if best is not None and active_route_id == best.route_id else None
        _idle_recovery_all(fleet, config, active_sr, orbit_kw, config["thermal"])
        if active_sr is not None and orbit_kw > 0:
            _apply_active_drains(fleet, active_sr, config)

    fault_events = sum(1 for e in events if e.get("event_type") == "FAULT")

    best_route = ""
    if route_energy:
        best_route = max(route_energy, key=lambda k: route_energy[k])

    duration_h = total_steps * dt_h
    avg_orbit_kw = energy_orbit_kwh / duration_h if duration_h > 0 else 0.0

    stats: dict[str, Any] = {
        "total_steps": total_steps,
        "duration_hours": duration_h,
        "energy_orbit_kwh": energy_orbit_kwh,
        "energy_ground_kwh": energy_ground_kwh,
        "avg_orbit_power_kw": avg_orbit_kw,
        "handoffs": handoffs,
        "fault_events": fault_events,
        "best_route_id": best_route,
        "route_energy_kwh": route_energy,
        "events": events,
        "power_rows": power_rows,
    }

    if outputs_dir is not None:
        reporting.write_event_log_csv(outputs_dir / "event_log.csv", events)
        reporting.write_power_results_csv(outputs_dir / "power_results.csv", power_rows)
        reporting.write_full_summary(
            outputs_dir / "summary_report.txt",
            config,
            stats,
        )
        write_simulation_visualizations(outputs_dir, config, stats)

    return stats
