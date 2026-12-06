"""CSV and summary reporting."""

from __future__ import annotations

import csv
from pathlib import Path
from typing import Any

from src.power import calculate_full_power_chain


def format_static_chain_report(chain: dict[str, Any], config: dict[str, Any]) -> str:
    """Build a text summary of the static power chain."""
    h = chain["helios"]
    a = chain["aphrodite"]
    g = chain["gaia"]
    gr = chain["ground"]
    area = config["helios"]["collector_area_m2"]

    lines = [
        "Helios Relay Network - Static Power Chain v0.1",
        "",
        "Helios Collector:",
        f"- Collector area: {area:,.0f} m^2",
        f"- Raw solar input: {h['raw_solar_input_kw']:,.2f} kW",
        f"- Electrical power: {h['electrical_power_kw']:,.2f} kW",
        f"- Laser output: {h['laser_output_kw']:,.2f} kW",
        "",
        "Aphrodite Relay:",
        f"- Captured input: {a['captured_input_kw']:,.2f} kW",
        f"- Converted/buffered power: {a['converted_buffered_power_kw']:,.2f} kW",
        f"- Outbound laser power: {a['outbound_laser_kw']:,.2f} kW",
        "",
        "Gaia Receiver:",
        f"- Captured input: {g['captured_input_kw']:,.2f} kW",
        f"- Delivered Earth-orbit power: {g['delivered_orbit_power_kw']:,.2f} kW",
        "",
        "Ground Delivery:",
        f"- Delivered ground power: {gr['delivered_ground_power_kw']:,.2f} kW",
        "",
        "Notes:",
        "- This is a conceptual first-pass model.",
        "- Losses follow baseline_config.json assumptions.",
        "- Target pilot orbit power (config): "
        f"{config.get('target_orbit_power_kw', 'N/A')} kW.",
    ]
    return "\n".join(lines)


def write_summary_report(chain: dict[str, Any], config: dict[str, Any], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(format_static_chain_report(chain, config), encoding="utf-8")


def write_event_log_csv(path: Path, events: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if not events:
        path.write_text(
            "timestamp_step,sim_day,sim_hour,event_type,route_id,source_node,"
            "relay_node,receiver_node,ground_site,message,severity\n",
            encoding="utf-8",
        )
        return
    fieldnames = list(events[0].keys())
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        w.writerows(events)


def write_power_results_csv(path: Path, rows: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if not rows:
        path.write_text(
            "timestamp_step,sim_day,sim_hour,active_route_id,helios_node,"
            "aphrodite_node,gaia_node,orbit_power_kw,ground_power_kw,route_score\n",
            encoding="utf-8",
        )
        return
    fieldnames = list(rows[0].keys())
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        w.writerows(rows)


def write_full_summary(path: Path, config: dict[str, Any], stats: dict[str, Any]) -> None:
    """Append simulation rollup after the static chain section."""
    chain = calculate_full_power_chain(config)
    static = format_static_chain_report(chain, config)
    c = config["constellation"]
    lines = [
        static,
        "",
        "=== Simulation summary (conceptual) ===",
        f"- Duration (simulated hours): {stats['duration_hours']:,.0f}",
        f"- Time steps: {stats['total_steps']}",
        f"- Nodes: Helios={c['helios_count']}, Aphrodite={c['aphrodite_count']}, "
        f"Gaia={c['gaia_count']}, ground_sites={c.get('ground_site_count', 0)}",
        f"- Total energy to orbit (kWh): {stats['energy_orbit_kwh']:,.2f}",
        f"- Total energy to ground (kWh): {stats['energy_ground_kwh']:,.2f}",
        f"- Average delivered orbit power (kW): {stats['avg_orbit_power_kw']:,.4f}",
        f"- Route handoffs (non-empty -> non-empty): {stats['handoffs']}",
        f"- Fault events logged: {stats['fault_events']}",
        f"- Best-performing route (by orbit energy): {stats['best_route_id'] or 'n/a'}",
        "",
        "Major limitations:",
        "- Coplanar circular orbits; link cones are placeholders.",
        "- No diffraction, pointing jitter, or ephemeris error.",
        "- HPRP and thermal models are simplified gate checks.",
        "- Ground path ignored when no rectenna sites configured.",
    ]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(lines), encoding="utf-8")
