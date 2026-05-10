# Virtual System Architecture

## Repository Layout

- `config/` — JSON parameters (baseline scenario).
- `src/` — Python modules: config, power, orbit, nodes, thermal, HPRP, routing, simulation, events, reporting.
- `tests/` — `pytest` suite.
- `outputs/` — generated CSV and summary (created by runs).
- `docs/` — reference specifications for humans and future agents.

## Data Flow (Target End State)

```text
config → simulation loop → (orbit, nodes, HPRP, routing, power, thermal)
       → events / reporting → outputs/
```

## Milestone 1

Only **config → power → reporting (summary)** is active; other modules are stubs or minimal helpers.

## Extension Points

- Replace circular orbit with numeric propagation.
- Add pandas-based result frames in `reporting.py`.
- Optional Streamlit dashboard (Phase 10, not required for v0.1).
