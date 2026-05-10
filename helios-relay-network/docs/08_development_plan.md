# Development Plan — Phased

## Phase 0 — Bootstrap

Folder structure, baseline config, README, docs, Python stubs, test stubs, `outputs/.gitkeep`. `python main.py` runs without crash.

## Phase 1 — Static Power Chain (Milestone 1 — current)

Single-string calculator Helios → Aphrodite → Gaia → ground; unit tests; `outputs/summary_report.txt`.

## Phase 2 — Node Classes

`BaseNode`, `HeliosCollector`, `AphroditeRelay`, `GaiaReceiver`, `RectennaSite` with status dictionaries.

## Phase 3 — Simplified Orbit Model

Circular orbits, angular separation, link eligibility vs `max_link_angle_deg`.

## Phase 4 — HPRP Gate Simulation

Identity, route, geometry, receiver readiness, thermal, emergency channel gates.

## Phase 5 — Routing Engine

Generate candidate routes, score, filter by HPRP, select best, track active route.

## Phase 6 — Simulation Loop

30 days × 1 h steps: update orbits, statuses, routes, power, thermal, logs.

## Phase 7 — Handoff Logic

Geometry window, score threshold, thermal orange, better route, faults.

## Phase 8 — Failure Scenarios

Deterministic faults: overheating, overload, lock loss, ground safety, comm loss.

## Phase 9 — Reporting

`event_log.csv`, `power_results.csv`, rich `summary_report.txt`.

## Phase 10 — Optional Dashboard

Streamlit / Plotly / matplotlib (deferred).
