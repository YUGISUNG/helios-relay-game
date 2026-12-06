"""Post-run charts and HTML index under outputs/viz/ (called after each simulation write)."""

from __future__ import annotations

import html
import json
from pathlib import Path
from typing import Any

import matplotlib

matplotlib.use("Agg")
import matplotlib.cm as cm
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.colors import ListedColormap


def _viz_dir(outputs_dir: Path) -> Path:
    d = outputs_dir / "viz"
    d.mkdir(parents=True, exist_ok=True)
    return d


def _plot_power_delivery(df: pd.DataFrame, out: Path, title_suffix: str) -> None:
    t = df["timestamp_step"]
    fig, ax1 = plt.subplots(figsize=(11, 4.2), dpi=120)
    ax1.plot(t, df["orbit_power_kw"], color="#1f4e79", lw=1.2, label="Orbit (kW)")
    ax1.set_xlabel("Step (1 h)")
    ax1.set_ylabel("Orbit power (kW)", color="#1f4e79")
    ax1.tick_params(axis="y", labelcolor="#1f4e79")
    ax1.grid(True, alpha=0.25)
    ax2 = ax1.twinx()
    ax2.plot(t, df["ground_power_kw"], color="#c0392b", lw=1.0, alpha=0.9, label="Ground (kW)")
    ax2.set_ylabel("Ground power (kW)", color="#c0392b")
    ax2.tick_params(axis="y", labelcolor="#c0392b")
    fig.suptitle(f"Delivered power vs. time {title_suffix}", fontsize=11, fontweight="bold")
    fig.tight_layout()
    fig.savefig(out)
    plt.close(fig)


def _plot_route_score(df: pd.DataFrame, out: Path, title_suffix: str) -> None:
    fig, ax = plt.subplots(figsize=(11, 3.5), dpi=120)
    ax.fill_between(df["timestamp_step"], df["route_score"], alpha=0.2, color="#6c3483")
    ax.plot(df["timestamp_step"], df["route_score"], color="#6c3483", lw=1.0)
    ax.set_xlabel("Step (1 h)")
    ax.set_ylabel("Route score")
    ax.set_title(f"Route score (heuristic) {title_suffix}")
    ax.grid(True, alpha=0.25)
    fig.tight_layout()
    fig.savefig(out)
    plt.close(fig)


def _plot_cumulative_energy(df: pd.DataFrame, dt_h: float, out: Path, title_suffix: str) -> None:
    e_o = (df["orbit_power_kw"].astype(float) * dt_h).cumsum()
    e_g = (df["ground_power_kw"].astype(float) * dt_h).cumsum()
    fig, ax = plt.subplots(figsize=(11, 3.8), dpi=120)
    ax.plot(df["timestamp_step"], e_o, color="#1f4e79", lw=1.3, label="Orbit energy (kWh)")
    ax.plot(df["timestamp_step"], e_g, color="#c0392b", lw=1.1, label="Ground energy (kWh)")
    ax.set_xlabel("Step (1 h)")
    ax.set_ylabel("Cumulative energy (kWh)")
    ax.legend(loc="lower right")
    ax.grid(True, alpha=0.25)
    fig.suptitle(f"Cumulative delivered energy {title_suffix}", fontsize=11, fontweight="bold")
    fig.tight_layout()
    fig.savefig(out)
    plt.close(fig)


def _plot_active_route_lane(df: pd.DataFrame, out: Path, title_suffix: str) -> None:
    routes = df["active_route_id"].fillna("").astype(str)
    uniques = sorted({r for r in routes if r})
    n = len(uniques)
    fig, ax = plt.subplots(figsize=(11, 2.0), dpi=120)
    if n == 0:
        ax.text(0.5, 0.5, "No active route recorded", ha="center", va="center", transform=ax.transAxes)
        ax.set_axis_off()
        fig.savefig(out)
        plt.close(fig)
        return
    mapping = {u: i for i, u in enumerate(uniques)}
    codes = np.array([mapping.get(r, -1) for r in routes], dtype=float)
    row = np.ma.masked_where(codes < 0, codes).reshape(1, -1)
    if n <= 20:
        base = plt.cm.tab20(np.linspace(0, 1, n, endpoint=False))
    else:
        base = cm.hsv(np.linspace(0, 0.9, n, endpoint=False))
    lcmap = ListedColormap(base)
    im = ax.imshow(
        row,
        aspect="auto",
        cmap=lcmap,
        vmin=0,
        vmax=n - 1,
        interpolation="nearest",
    )
    ax.set_yticks([])
    ax.set_xlabel("Step (1 h)")
    ax.set_title(f"Active Helios–Aphrodite–Gaia route {title_suffix}")
    cbar = plt.colorbar(im, ax=ax, orientation="vertical", fraction=0.035, pad=0.02)
    cbar.set_ticks(range(n))
    cbar.set_ticklabels(uniques, fontsize=7)
    fig.tight_layout()
    fig.savefig(out)
    plt.close(fig)


def _plot_events_timeline(ev: pd.DataFrame, total_steps: int, out: Path, title_suffix: str) -> None:
    if ev.empty or "event_type" not in ev.columns:
        fig, ax = plt.subplots(figsize=(11, 2.5), dpi=120)
        ax.text(0.5, 0.5, "No events in log", ha="center", va="center", transform=ax.transAxes)
        ax.set_axis_off()
        fig.savefig(out)
        plt.close(fig)
        return
    types = ev["event_type"].astype(str).unique()
    ymap = {t: i for i, t in enumerate(sorted(types))}
    ys = [ymap[t] for t in ev["event_type"]]
    colors = {
        "HANDOFF": "#2980b9",
        "ROUTE_START": "#27ae60",
        "ROUTE_END": "#e67e22",
        "HPRP_DENY": "#c0392b",
        "FAULT": "#8e44ad",
    }
    fig, ax = plt.subplots(figsize=(11, 3.2), dpi=120)
    for t in types:
        mask = ev["event_type"] == t
        sub = ev.loc[mask]
        c = colors.get(t, "#7f8c8d")
        ax.scatter(
            sub["timestamp_step"],
            [ymap[t]] * len(sub),
            s=36,
            c=c,
            label=t,
            alpha=0.85,
            edgecolors="white",
            linewidths=0.4,
        )
    ax.set_xlim(-0.5, max(total_steps - 0.5, 0.5))
    ax.set_yticks(list(ymap.values()))
    ax.set_yticklabels(list(ymap.keys()))
    ax.set_xlabel("Step (1 h)")
    ax.set_title(f"Control and fault events {title_suffix}")
    ax.legend(loc="upper right", fontsize=8, ncol=2)
    ax.grid(True, axis="x", alpha=0.2)
    fig.tight_layout()
    fig.savefig(out)
    plt.close(fig)


def _write_index_html(
    viz: Path,
    files: list[tuple[str, str]],
    meta: dict[str, Any],
) -> None:
    """files: list of (filename, human description)."""
    parts = [
        "<!DOCTYPE html><html lang='en'><head><meta charset='utf-8'/>",
        "<meta name='viewport' content='width=device-width, initial-scale=1'/>",
        "<title>Helios Relay Network — run visualization</title>",
        "<style>body{font-family:Segoe UI,system-ui,sans-serif;max-width:1100px;margin:24px auto;padding:0 16px;background:#0d1117;color:#e6edf3;}",
        "h1{font-size:1.35rem;} h2{font-size:1rem;margin-top:2rem;color:#8b949e;} img{max-width:100%;border-radius:6px;border:1px solid #30363d;}",
        ".meta{color:#8b949e;font-size:0.9rem;margin-bottom:2rem;}</style></head><body>",
        "<h1>Simulation run — visual summary</h1>",
        f"<p class='meta'>{html.escape(json.dumps(meta, indent=2))}</p>",
    ]
    for fname, desc in files:
        parts.append(f"<h2>{html.escape(desc)}</h2>")
        parts.append(f"<p><img src='{html.escape(fname)}' alt='{html.escape(desc)}'/></p>")
    parts.append("</body></html>")
    (viz / "index.html").write_text("".join(parts), encoding="utf-8")


def write_simulation_visualizations(
    outputs_dir: Path,
    config: dict[str, Any],
    stats: dict[str, Any],
) -> list[Path]:
    """
    Read power_results.csv and event_log.csv from outputs_dir and write PNGs + index.html
    under outputs_dir/viz/.
    """
    power_csv = outputs_dir / "power_results.csv"
    event_csv = outputs_dir / "event_log.csv"
    if not power_csv.is_file():
        return []

    df = pd.read_csv(power_csv)
    if df.empty:
        return []

    ev = pd.read_csv(event_csv) if event_csv.is_file() else pd.DataFrame()

    dt_h = float(config["time_step_hours"])
    days = int(config["simulation_days"])
    title_suffix = f"({days} d, Δt={dt_h:g} h)"

    viz = _viz_dir(outputs_dir)
    written: list[Path] = []

    p1 = viz / "power_delivery.png"
    _plot_power_delivery(df, p1, title_suffix)
    written.append(p1)

    p2 = viz / "route_score.png"
    _plot_route_score(df, p2, title_suffix)
    written.append(p2)

    p3 = viz / "cumulative_energy.png"
    _plot_cumulative_energy(df, dt_h, p3, title_suffix)
    written.append(p3)

    p4 = viz / "active_route_lane.png"
    _plot_active_route_lane(df, p4, title_suffix)
    written.append(p4)

    p5 = viz / "events_timeline.png"
    _plot_events_timeline(ev, int(stats.get("total_steps", len(df))), p5, title_suffix)
    written.append(p5)

    meta = {
        "total_steps": stats.get("total_steps"),
        "avg_orbit_power_kw": round(stats.get("avg_orbit_power_kw", 0.0), 6),
        "handoffs": stats.get("handoffs"),
        "fault_events": stats.get("fault_events"),
        "best_route_id": stats.get("best_route_id"),
    }
    file_meta = [
        ("power_delivery.png", "Orbit and ground delivered power each simulated hour"),
        ("route_score.png", "Heuristic route score over the horizon"),
        ("cumulative_energy.png", "Integrated orbit and ground energy (kWh)"),
        ("active_route_lane.png", "Which Helios–Aphrodite–Gaia triple is active (blank = none)"),
        ("events_timeline.png", "Route starts, handoffs, HPRP denials, faults"),
    ]
    _write_index_html(viz, file_meta, meta)
    written.append(viz / "index.html")

    return written
