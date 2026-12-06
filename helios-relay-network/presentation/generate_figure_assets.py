"""
Generate publication-style figures for the PhD-level presentation deck.
Run from repo root: python presentation/generate_figure_assets.py
Requires: matplotlib, pandas (see requirements.txt at repo root).
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import numpy as np
import pandas as pd
from matplotlib import animation

ROOT = Path(__file__).resolve().parent.parent
FIG = Path(__file__).resolve().parent / "figures"
OUT_CSV = ROOT / "outputs" / "power_results.csv"
CFG = ROOT / "config" / "baseline_config.json"


def _load_config() -> dict:
    with CFG.open(encoding="utf-8") as f:
        return json.load(f)


def fig_power_timeseries() -> None:
    df = pd.read_csv(OUT_CSV)
    t = df["timestamp_step"]
    fig, ax1 = plt.subplots(figsize=(10, 4.5), dpi=150)
    ax1.plot(t, df["orbit_power_kw"], color="#1a5276", lw=1.2, label="Orbit delivery (kW)")
    ax1.set_xlabel("Simulation step (1 h)")
    ax1.set_ylabel("Orbit power (kW)", color="#1a5276")
    ax1.tick_params(axis="y", labelcolor="#1a5276")
    ax1.grid(True, alpha=0.3)
    ax2 = ax1.twinx()
    ax2.plot(t, df["ground_power_kw"], color="#b03a2e", lw=1.0, alpha=0.85, label="Ground (kW)")
    ax2.set_ylabel("Ground power (kW)", color="#b03a2e")
    ax2.tick_params(axis="y", labelcolor="#b03a2e")
    fig.suptitle(
        "Helios Relay Network — Delivered power vs. time (deterministic baseline)",
        fontsize=11,
        fontweight="bold",
    )
    fig.tight_layout()
    fig.savefig(FIG / "fig_power_timeseries.png")
    plt.close(fig)


def fig_route_score() -> None:
    df = pd.read_csv(OUT_CSV)
    fig, ax = plt.subplots(figsize=(10, 3.5), dpi=150)
    ax.fill_between(df["timestamp_step"], df["route_score"], alpha=0.25, color="#6c3483")
    ax.plot(df["timestamp_step"], df["route_score"], color="#6c3483", lw=1.0)
    ax.set_xlabel("Simulation step (1 h)")
    ax.set_ylabel("Route score (arb. units)")
    ax.set_title("Composite route score (power × thermal margin factor × geometry)")
    ax.grid(True, alpha=0.3)
    fig.tight_layout()
    fig.savefig(FIG / "fig_route_score.png")
    plt.close(fig)


def fig_architecture_schematic() -> None:
    fig, ax = plt.subplots(figsize=(10, 3.2), dpi=150)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 3)
    ax.axis("off")
    boxes = [
        (0.2, 1.0, 1.4, 1.0, "Sun\n(exogenous)"),
        (2.0, 1.0, 1.6, 1.0, "Mercury region\nHelios collectors"),
        (4.0, 1.0, 1.6, 1.0, "Venus region\nAphrodite relays"),
        (6.0, 1.0, 1.5, 1.0, "Earth region\nGaia receivers"),
        (8.0, 1.0, 1.6, 1.0, "Ground\nrectenna"),
    ]
    for x, y, w, h, txt in boxes:
        r = mpatches.FancyBboxPatch(
            (x, y), w, h, boxstyle="round,pad=0.05", ec="#2c3e50", fc="#eaf2f8", lw=1.2
        )
        ax.add_patch(r)
        ax.text(x + w / 2, y + h / 2, txt, ha="center", va="center", fontsize=8)
    for i, (x0, _, w0, _, _) in enumerate(boxes[:-1]):
        x1, _, w1, _, _ = boxes[i + 1]
        ax.annotate(
            "",
            xy=(x1, 1.5),
            xytext=(x0 + w0, 1.5),
            arrowprops=dict(arrowstyle="->", color="#34495e", lw=1.5),
        )
    ax.text(5.0, 2.55, "Conceptual laser relay → optional microwave downlink", ha="center", fontsize=9)
    fig.suptitle("End-to-end architecture (virtual prototype)", fontsize=11, fontweight="bold", y=0.98)
    fig.tight_layout()
    fig.savefig(FIG / "fig_architecture.png")
    plt.close(fig)


def fig_polar_constellation(cfg: dict, step: int) -> None:
    """Toy coplanar angles at a given step (mirrors orbit.advance_orbit logic)."""
    dt = float(cfg["time_step_hours"])
    nh = int(cfg["constellation"]["helios_count"])
    na = int(cfg["constellation"]["aphrodite_count"])
    ng = int(cfg["constellation"]["gaia_count"])
    pm = float(cfg["zones"]["mercury"]["orbital_period_days"])
    pv = float(cfg["zones"]["venus"]["orbital_period_days"])
    pe = float(cfg["zones"]["earth"]["orbital_period_days"])
    wm = 360.0 / pm / 24.0 * dt * step
    wv = 360.0 / pv / 24.0 * dt * step
    we = 360.0 / pe / 24.0 * dt * step
    ang_h = np.array([(360.0 / nh) * i + wm for i in range(nh)]) % 360.0
    ang_a = np.array([(360.0 / na) * i + 15.0 + wv for i in range(na)]) % 360.0
    ang_g = np.array([(360.0 / ng) * i + we for i in range(ng)]) % 360.0

    fig = plt.figure(figsize=(6, 6), dpi=150)
    ax = fig.add_subplot(polar=True)
    ax.set_theta_zero_location("E")
    ax.set_theta_direction(1)
    ax.scatter(np.radians(ang_h), np.ones(nh) * 0.35, s=40, c="#2980b9", label="Helios", zorder=5)
    ax.scatter(np.radians(ang_a), np.ones(na) * 0.62, s=35, c="#8e44ad", label="Aphrodite", zorder=5)
    ax.scatter(np.radians(ang_g), np.ones(ng) * 0.88, s=55, c="#27ae60", label="Gaia", zorder=5)
    ax.set_ylim(0, 1)
    ax.set_yticklabels([])
    ax.set_title(f"Coplanar placeholder geometry — step {step}", pad=16, fontsize=10)
    ax.legend(loc="upper right", bbox_to_anchor=(1.25, 1.1))
    fig.tight_layout()
    fig.savefig(FIG / f"fig_polar_step_{step}.png")
    plt.close(fig)


def fig_energy_summary(cfg: dict) -> None:
    with (ROOT / "outputs" / "summary_report.txt").open(encoding="utf-8") as f:
        text = f.read()
    # Parse a few numbers from last run
    df = pd.read_csv(OUT_CSV)
    e_orbit = (df["orbit_power_kw"] * float(cfg["time_step_hours"])).sum()
    e_gnd = (df["ground_power_kw"] * float(cfg["time_step_hours"])).sum()
    labels = ["Energy to orbit\n(kWh)", "Energy to ground\n(kWh)"]
    vals = [e_orbit, e_gnd]
    fig, ax = plt.subplots(figsize=(5, 4), dpi=150)
    bars = ax.bar(labels, vals, color=["#1a5276", "#b03a2e"], edgecolor="#2c3e50")
    ax.set_ylabel("kWh (30 d × 1 h steps)")
    ax.set_title("Integrated delivered energy — baseline deterministic run")
    for b, v in zip(bars, vals):
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + max(vals) * 0.02, f"{v:,.1f}", ha="center")
    fig.tight_layout()
    fig.savefig(FIG / "fig_energy_bars.png")
    plt.close(fig)


def animation_timeline_gif() -> None:
    """Short GIF: orbit power trace builds + step counter (subsampled)."""
    df = pd.read_csv(OUT_CSV)
    stride = max(1, len(df) // 120)
    frames_idx = list(range(0, len(df), stride))
    if frames_idx[-1] != len(df) - 1:
        frames_idx.append(len(df) - 1)

    fig, ax = plt.subplots(figsize=(9, 4), dpi=100)
    (line,) = ax.plot([], [], color="#1a5276", lw=1.5)
    ax.set_xlim(0, len(df))
    ymin = float(df["orbit_power_kw"].min()) * 0.95
    ymax = float(df["orbit_power_kw"].max()) * 1.05
    ax.set_ylim(ymin, ymax)
    ax.set_xlabel("Step (h)")
    ax.set_ylabel("Orbit power (kW)")
    ax.grid(True, alpha=0.3)
    title = ax.set_title("Step 0", fontsize=11)

    def init():
        line.set_data([], [])
        return (line, title)

    def update(i):
        idx = frames_idx[i]
        sub = df.iloc[: idx + 1]
        line.set_data(sub["timestamp_step"], sub["orbit_power_kw"])
        title.set_text(f"Elapsed steps: {idx} / {len(df)-1}")
        return (line, title)

    anim = animation.FuncAnimation(
        fig,
        update,
        frames=len(frames_idx),
        init_func=init,
        blit=False,
        interval=60,
    )
    gif_path = FIG / "anim_orbit_power.gif"
    try:
        anim.save(gif_path, writer="pillow", fps=15)
    except Exception as e:
        print(f"GIF export skipped: {e}", file=sys.stderr)
    plt.close(fig)


def main() -> None:
    if not OUT_CSV.is_file():
        print(f"Missing {OUT_CSV}; run: python main.py", file=sys.stderr)
        sys.exit(1)
    FIG.mkdir(parents=True, exist_ok=True)
    cfg = _load_config()
    fig_power_timeseries()
    fig_route_score()
    fig_architecture_schematic()
    fig_polar_constellation(cfg, step=0)
    fig_polar_constellation(cfg, step=360)
    fig_energy_summary(cfg)
    animation_timeline_gif()
    print(f"Wrote figures under {FIG}")


if __name__ == "__main__":
    main()
