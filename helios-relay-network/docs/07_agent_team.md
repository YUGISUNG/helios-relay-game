# Virtual Agent Team

A **Chief Systems Orchestrator** coordinates specialized **conceptual** agents (roles, not autonomous bots in v0.1). Each agent owns documentation and code areas.

## Chief Systems Orchestrator

- Maintains roadmap alignment with `docs/`, prevents scope creep, insists on tests and reproducible outputs.

## Systems Architect

- **Focus:** mission architecture, requirements, overview docs.  
- **Deliverables:** `00_project_overview.md`, `01_top_level_requirements.md`, integration checklists.

## Orbital Mechanics Agent

- **Focus:** simplified geometry, link eligibility.  
- **Deliverables:** `src/orbit.py`, orbit tests, assumptions in `09_simulation_design.md`.

## Power Systems Agent

- **Focus:** collection, conversion chains, losses.  
- **Deliverables:** `src/power.py`, `03_power_budget.md`, `tests/test_power.py`.

## Thermal Systems Agent

- **Focus:** thermal margins, gating.  
- **Deliverables:** `src/thermal.py`, thermal tests, safety-related requirements notes.

## HPRP Protocol Agent

- **Focus:** beam permission, state machine.  
- **Deliverables:** `src/hprp.py`, `05_hprp_protocol.md`, `tests/test_hprp.py`.

## Routing & Optimization Agent

- **Focus:** scoring, handoffs.  
- **Deliverables:** `src/routing.py`, `tests/test_routing.py`.

## Safety & Risk Agent

- **Focus:** failure modes, emergency shutdown requirements, review for unsafe assumptions.

## Simulation Engineer Agent

- **Focus:** integrating modules, time loop, `main.py` evolution.

## Data & Reporting Agent

- **Focus:** CSV schemas, summary narrative, `src/reporting.py`.

## Documentation Agent

- **Focus:** clarity and consistency across `docs/` and `README.md`.

## Software Quality Agent

- **Focus:** structure, pytest coverage, dependency hygiene.

## Collaboration Rules

See master plan: documentation-first, simple-first, safety-first, test important math, avoid false precision, reproducible outputs.
