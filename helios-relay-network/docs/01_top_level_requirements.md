# Top-Level Requirements

## TR-1 Virtual-Only Scope

The system shall remain a software simulation and documentation effort. It shall not provide construction instructions for real high-power beam hardware or weaponization.

## TR-2 Traceable Assumptions

Any assumption that affects computed power, routing, or safety behavior shall be documented in `docs/` or in code comments where localized.

## TR-3 Reproducibility

Given the same `baseline_config.json`, deterministic calculations shall produce the same numerical results (no hidden randomness unless explicitly configured later).

## TR-4 Static Power Chain (Milestone 1)

The tool shall compute a single-string chain:

`Helios → Aphrodite → Gaia → optional ground`

and report orbit and ground delivered power using config efficiencies.

## TR-5 Future: HPRP Gating

No simulated beam shall be considered “active” for dynamic simulation until HPRP gates pass (Milestone 4+).

## TR-6 Future: Thermal Safety

Routing shall respect thermal states and block or hand off when margins are unsafe (Milestone 4+).

## TR-7 Testing

Power, orbit, HPRP, routing, and simulation logic shall have automated tests appropriate to their maturity (see `10_testing_plan.md`).

## TR-8 Outputs

Future milestones shall write structured outputs under `outputs/` (`event_log.csv`, `power_results.csv`, `summary_report.txt`) as described in `09_simulation_design.md`.
