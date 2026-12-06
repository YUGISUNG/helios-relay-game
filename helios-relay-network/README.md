> Recovered research subsystem from commit 8c839c1. Its native scenario and time-step proxies are separate from the browser v0.1 budget. Static conversion parity is tested with matched inputs; this is not independent physical validation. See [the repository audit](../docs/repository-audit.md).

# Helios Relay Network

**Conceptual simulation only.** This project models a fictional Mercury-region → Venus-region → Earth-region **laser relay** with optional **microwave** ground delivery. It does **not** instruct how to build real high-power beam hardware.

## What This Is

A **virtual**, first-pass Python tool chain: documented assumptions, modular `src/` code, and `pytest`. The codebase includes:

- **Static power chain** (Helios → Aphrodite → Gaia → rectenna) for nominal budgets.
- **Coplanar circular orbits** with placeholder link cones (`max_link_angle_deg`).
- **HPRP-style gates** (identity, geometry, receiver readiness, thermal, emergency channel, ground safety).
- **Route scoring**, **route stickiness** (reduces spurious handoffs), and a **30-day / 1-hour** time-stepped loop.
- **Thermal margins** (drain under load, idle recovery).
- **Deterministic fault injection** via `config/baseline_config.json` → `failures.schedule`.
- **Outputs:** `event_log.csv`, `power_results.csv`, `summary_report.txt`.

See `docs/` for architecture, ConOps, HPRP concept, and the phased development plan.

## Folder Structure

```text
helios-relay-network/
├── README.md
├── requirements.txt
├── main.py
├── config/baseline_config.json
├── docs/
├── src/
├── tests/
├── outputs/
└── notebooks/
```

## Setup

```bash
cd helios-relay-network
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## Run Simulation

On Windows, double-click:

```text
Run Helios Calculator.bat
```

The launcher creates `.venv` on first run, installs missing dependencies, runs the simulation, and opens the visual report.
The first run can take a few minutes while dependencies install; later runs should be much faster.

You can also run it from PowerShell:

```powershell
.\Run Helios Calculator.bat
```

Manual command-line run:

```bash
python main.py
```

Runs the full scenario from `config/baseline_config.json` (default 30 days, 1 h steps), prints a short completion line, and writes:

- `outputs/summary_report.txt` — static chain plus simulation rollup (energy, handoffs, faults, best route).
- `outputs/event_log.csv` — route starts, handoffs, HPRP denials, faults.
- `outputs/power_results.csv` — per-step orbit/ground power and route score.
- `outputs/viz/` — charts and `index.html` (open in a browser after each run to see power, energy, active route, and events).

## Run Tests

```bash
python -m pytest
```

## Failure schedule (optional)

In `baseline_config.json`, under `failures.schedule`, add entries such as:

```json
{"at_step": 100, "type": "helios_overheat", "index": 0},
{"at_step": 200, "type": "aphrodite_overload", "index": 0},
{"at_step": 300, "type": "gaia_beam_lock", "index": 0},
{"at_step": 400, "type": "ground_safety", "index": 0},
{"at_step": 500, "type": "comm_loss", "kind": "helios", "index": 1},
{"at_step": 600, "type": "emergency_channel_loss"}
```

Types are interpreted in `src/simulation.py` (`_apply_scheduled_failures`).

## Current Limitations

- Coplanar toy geometry; not real interplanetary visibility or light-time.
- No diffraction, pointing jitter, or atmospheric losses on the laser legs.
- Efficiencies in JSON are **illustrative**, not validated engineering data.
- Optional dashboard (Streamlit / Plotly) is out of scope for this baseline.

## Safety Boundary

Software simulation and high-level assumptions only. No weaponization or construction instructions for hazardous hardware.
