# Helios Relay Network — Codex Orchestrator & Agent Team Master Plan

## File Purpose

This file is designed to be given directly to Codex inside Visual Studio / VS Code.

Codex should use this file as the **master instruction document** for creating a virtual engineering project for the **Helios Relay Network**.

The goal is to create:

1. A complete virtual project folder.
2. A set of reference Markdown documents.
3. An orchestrator agent.
4. A specialized multi-agent team.
5. A full task plan the orchestrator can assign to the team.
6. A working Python-based virtual simulation project.

This project is currently conceptual and virtual. It is not intended to build real satellites or real power-beaming hardware.

---

# 1. Project Name

## Helios Relay Network

A conceptual Mercury → Venus → Earth space-based solar energy relay system.

---

# 2. Core Concept

The Helios Relay Network is a Kardashev Type II stepping-stone concept.

Instead of attempting to build a full Dyson sphere or Dyson swarm immediately, this project begins with a modular interplanetary solar power relay network.

The system concept:

```text
Sun
 ↓
Helios Collector Satellites
 ↓ Laser Power Transfer
Aphrodite Relay Satellites
 ↓ Laser Power Transfer
Gaia Earth-Orbit Receivers
 ↓ Microwave Power Beaming
Ground Rectenna Sites
 ↓
Electrical Grid / Local Power Use
```

The project simulates how power could be collected near Mercury’s orbital region, relayed near Venus’s orbital region, received near Earth, and optionally delivered to ground-based rectenna sites.

---

# 3. Project Status

## Current Phase

Pre-Phase A Virtual Concept Development

## Current Goal

Build a virtual simulation project that can test:

1. simplified orbital positions
2. satellite constellation sizing
3. power collection
4. power transmission losses
5. relay behavior
6. HPRP routing logic
7. route handoff behavior
8. thermal limits
9. failure modes
10. delivered power over time

---

# 4. Mission Statement

Design and simulate a modular space-based solar energy relay architecture that collects high-intensity solar energy in the Mercury orbital region and routes usable power through a Venus-region relay network toward Earth-region infrastructure.

Primary virtual target:

```text
Deliver 1 MW of usable electrical power to Earth orbit in a pilot-scale simulation.
```

Optional secondary target:

```text
Deliver 1 MW of usable electrical power to the ground through microwave downlink and a rectenna site.
```

---

# 5. Core Architecture

## 5.1 Satellite Classes

### Helios-1 Collector

Location:

```text
Heliocentric orbit near Mercury’s orbital region.
```

Role:

```text
Collect intense sunlight, convert it to electrical power, and transmit power outward using laser power transfer.
```

Main challenges:

- thermal survival
- high-temperature solar collection
- high-power laser transmission
- precision beam pointing

---

### Aphrodite-1 Relay

Location:

```text
Heliocentric orbit near Venus’s orbital region.
```

Role:

```text
Receive laser power from Helios collectors, condition and buffer the energy, then retransmit laser power toward Earth-region receivers.
```

Main challenges:

- receiving interplanetary laser power
- converting incoming beam energy
- buffering energy
- retransmitting power
- dual-direction pointing

---

### Gaia-1 Earth Receiver

Location:

```text
Earth orbit / Earth-region orbital infrastructure.
```

Role:

```text
Receive laser power from Aphrodite relays, convert it into electrical power, and optionally convert it into microwave power for transmission to ground rectenna sites.
```

Main challenges:

- laser receiving
- conversion efficiency
- microwave downlink safety
- Earth-delivery control

---

### Rectenna Ground Station

Location:

```text
Controlled ground receiver site on Earth.
```

Role:

```text
Receive microwave power from Gaia receivers and convert it into usable electricity.
```

Main challenges:

- safety perimeter
- grid connection
- microwave capture
- rectenna conversion
- aviation / wildlife / access safety

---

# 6. Important Design Assumptions

## 6.1 Orbital Placement

The system should not assume satellites orbit Mercury or Venus directly.

Preferred architecture:

- Helios collectors operate in heliocentric orbits near Mercury’s orbital region.
- Aphrodite relays operate in heliocentric orbits near Venus’s orbital region.
- Gaia receivers operate near Earth / Earth orbit.

## 6.2 Venus Is a Relay Region

Venus itself is not the target.

The Venus orbital region is used as a relay lane between Mercury-region collectors and Earth-region receivers.

## 6.3 Transmission Methods

Preferred first-pass architecture:

```text
Mercury region → Venus region: Laser power transfer
Venus region → Earth region: Laser power transfer
Earth orbit → ground: Microwave power beaming
```

## 6.4 Initial Simulation Scale

Minimum viable virtual simulation:

```text
12 Helios satellites
12 Aphrodite satellites
3 Gaia satellites
1 optional ground rectenna site
30 simulated days
1-hour time steps
```

---

# 7. Reference Documents to Create

Codex must create the following Markdown documents inside the `docs/` folder.

```text
docs/
├── 00_project_overview.md
├── 01_top_level_requirements.md
├── 02_conops.md
├── 03_power_budget.md
├── 04_technology_gap_map.md
├── 05_hprp_protocol.md
├── 06_virtual_system_architecture.md
├── 07_agent_team.md
├── 08_development_plan.md
├── 09_simulation_design.md
└── 10_testing_plan.md
```

Each document should be written cleanly, professionally, and in a way that future agents can reference.

---

# 8. Required Project Folder Structure

Codex must create the following folder structure.

```text
helios-relay-network/
│
├── README.md
├── requirements.txt
├── main.py
│
├── docs/
│   ├── 00_project_overview.md
│   ├── 01_top_level_requirements.md
│   ├── 02_conops.md
│   ├── 03_power_budget.md
│   ├── 04_technology_gap_map.md
│   ├── 05_hprp_protocol.md
│   ├── 06_virtual_system_architecture.md
│   ├── 07_agent_team.md
│   ├── 08_development_plan.md
│   ├── 09_simulation_design.md
│   └── 10_testing_plan.md
│
├── config/
│   └── baseline_config.json
│
├── src/
│   ├── __init__.py
│   ├── config_loader.py
│   ├── constants.py
│   ├── nodes.py
│   ├── orbit.py
│   ├── power.py
│   ├── thermal.py
│   ├── hprp.py
│   ├── routing.py
│   ├── simulation.py
│   ├── events.py
│   └── reporting.py
│
├── tests/
│   ├── __init__.py
│   ├── test_power.py
│   ├── test_orbit.py
│   ├── test_routing.py
│   ├── test_hprp.py
│   └── test_simulation.py
│
├── outputs/
│   ├── .gitkeep
│   ├── event_log.csv
│   ├── power_results.csv
│   └── summary_report.txt
│
└── notebooks/
    └── README.md
```

---

# 9. Baseline Configuration File

Codex must create:

```text
config/baseline_config.json
```

With the following baseline values:

```json
{
  "simulation_days": 30,
  "time_step_hours": 1,
  "target_orbit_power_kw": 1000,

  "zones": {
    "mercury": {
      "radius_au": 0.40,
      "orbital_period_days": 88,
      "solar_intensity_w_m2": 8500
    },
    "venus": {
      "radius_au": 0.72,
      "orbital_period_days": 225,
      "solar_intensity_w_m2": 2600
    },
    "earth": {
      "radius_au": 1.00,
      "orbital_period_days": 365,
      "solar_intensity_w_m2": 1361
    }
  },

  "constellation": {
    "helios_count": 12,
    "aphrodite_count": 12,
    "gaia_count": 3,
    "ground_site_count": 1
  },

  "helios": {
    "collector_area_m2": 1500,
    "solar_conversion_efficiency": 0.30,
    "power_conditioning_efficiency": 0.90,
    "laser_conversion_efficiency": 0.50
  },

  "aphrodite": {
    "max_receive_power_kw": 250,
    "beam_capture_efficiency": 0.70,
    "laser_receiver_efficiency": 0.50,
    "buffer_efficiency": 0.85,
    "laser_retransmit_efficiency": 0.50
  },

  "gaia": {
    "max_receive_power_kw": 500,
    "beam_capture_efficiency": 0.70,
    "laser_receiver_efficiency": 0.50,
    "power_conditioning_efficiency": 0.90,
    "microwave_conversion_efficiency": 0.70
  },

  "ground_site": {
    "microwave_capture_efficiency": 0.80,
    "rectenna_conversion_efficiency": 0.75
  },

  "routing": {
    "max_link_angle_deg": 45,
    "handoff_threshold_score": 0.50
  },

  "thermal": {
    "starting_margin_percent": 100,
    "green_threshold": 70,
    "yellow_threshold": 40,
    "orange_threshold": 20,
    "red_threshold": 1
  }
}
```

---

# 10. Agent Team Architecture

Codex must create a conceptual multi-agent team under the control of a central orchestrator.

This does not require building real autonomous AI agents in v0.1 unless specifically requested later.

For now, Codex should create the reference structure, agent roles, task ownership, and optional Python stubs for future agent simulation.

## 10.1 Orchestrator

### Name

Chief Systems Orchestrator

### Role

The orchestrator coordinates the full virtual project.

Responsibilities:

1. read all reference documents
2. maintain the project roadmap
3. assign tasks to specialized agents
4. verify outputs are consistent with the architecture
5. prevent scope creep
6. prioritize working simulation code over speculative detail
7. coordinate documentation updates
8. ensure safety assumptions are preserved
9. ensure the project remains virtual and simulation-focused
10. produce final integration summaries

### Orchestrator Rules

The orchestrator must:

- never allow undocumented assumptions into code
- never let one subsystem change break another subsystem
- keep all agent work tied to the reference documents
- require tests for simulation logic
- require clear outputs in `outputs/`
- favor simple, working models before complex realism
- mark speculative features clearly
- preserve safety-first behavior in all beam-routing logic

---

# 11. Specialized Agent Team

Codex must define the following agents in:

```text
docs/07_agent_team.md
```

Each agent should have:

- name
- persona inspiration
- domain focus
- responsibilities
- deliverables
- handoff rules
- quality checklist

The agents are inspired by historical and modern excellence, but they should not claim to literally be those people.

They should personify the kind of thinking required from the best minds in the relevant domains.

## 11.1 Systems Architect Agent

Domain: mission architecture, systems engineering, infrastructure planning.

Responsibilities:

- maintain top-level system architecture
- ensure Helios, Aphrodite, Gaia, and Rectenna systems work together
- resolve inconsistencies between documents and code
- maintain `docs/00_project_overview.md`
- maintain `docs/01_top_level_requirements.md`
- maintain system diagrams in text form

Deliverables:

- architecture overview
- component relationships
- requirements traceability notes
- integration checklist

## 11.2 Orbital Mechanics Agent

Domain: astrodynamics and mission geometry.

Responsibilities:

- create simplified circular orbit model for v0.1
- calculate angular position updates
- define link geometry rules
- document assumptions clearly
- prepare future upgrade path to realistic orbital mechanics

Deliverables:

- `src/orbit.py`
- orbit-related tests
- orbital assumptions section in docs
- route geometry helper functions

## 11.3 Power Systems Agent

Domain: space power systems and energy conversion.

Responsibilities:

- implement solar collection calculations
- implement power conversion chain
- implement laser transfer loss estimates
- implement microwave downlink estimates
- maintain `docs/03_power_budget.md`

Deliverables:

- `src/power.py`
- `tests/test_power.py`
- power budget tables
- power flow calculations

## 11.4 Thermal Systems Agent

Domain: spacecraft thermal control.

Responsibilities:

- create simplified thermal margin model
- define thermal color states
- model thermal loss during active transfer
- model recovery during idle time
- enforce thermal safety gates in routing

Deliverables:

- `src/thermal.py`
- thermal tests
- thermal assumptions in docs
- failure scenario for overheating

## 11.5 HPRP Protocol Agent

Domain: network protocols, spacecraft communications, grid-control logic.

Responsibilities:

- implement simplified HPRP message flow
- enforce beam permission gates
- model node authentication
- model route approval
- model shutdown messages
- maintain `docs/05_hprp_protocol.md`

Deliverables:

- `src/hprp.py`
- `tests/test_hprp.py`
- HPRP state machine
- HPRP message log format

## 11.6 Routing & Optimization Agent

Domain: network optimization and route planning.

Responsibilities:

- score possible routes
- select best active route
- trigger handoffs
- avoid overheated or unsafe nodes
- track route performance

Deliverables:

- `src/routing.py`
- `tests/test_routing.py`
- route scoring algorithm
- handoff logic

## 11.7 Safety & Risk Agent

Domain: safety-critical aerospace and energy systems.

Responsibilities:

- enforce no-beam-without-authentication rule
- define failure modes
- ensure emergency shutdown behavior
- maintain safety notes in requirements and ConOps
- review all code for unsafe assumptions

Deliverables:

- failure scenario definitions
- emergency shutdown logic requirements
- safety checklist
- risk matrix updates

## 11.8 Simulation Engineer Agent

Domain: scientific computing and simulation development.

Responsibilities:

- integrate all modules into a working simulation loop
- run 30-day simulation
- generate event logs
- generate power results
- produce summary report

Deliverables:

- `src/simulation.py`
- `main.py`
- `outputs/event_log.csv`
- `outputs/power_results.csv`
- `outputs/summary_report.txt`

## 11.9 Data & Reporting Agent

Domain: mission analytics and technical reporting.

Responsibilities:

- structure output data
- generate CSV files
- generate summary report
- optionally create basic plots later
- ensure results are understandable

Deliverables:

- `src/reporting.py`
- summary report format
- output schema
- results interpretation notes

## 11.10 Documentation Agent

Domain: aerospace technical writing.

Responsibilities:

- create and maintain all Markdown reference files
- keep docs aligned with code
- document assumptions, limitations, and next steps
- ensure language is clear and professional

Deliverables:

- all files in `docs/`
- README
- changelog notes if added later

## 11.11 Software Quality Agent

Domain: senior Python engineering and testing.

Responsibilities:

- enforce clean Python structure
- create unit tests
- prevent fragile code
- keep functions small and understandable
- ensure project runs from `main.py`

Deliverables:

- test files
- code review checklist
- requirements file
- runnable baseline project

---

# 12. Agent Collaboration Rules

All agents must obey these rules.

## 12.1 Documentation First

If an assumption affects simulation behavior, it must be documented.

## 12.2 Simple First

Build the simplest working version before adding realism.

## 12.3 Safety First

No simulated beam should activate unless HPRP gates pass.

## 12.4 Test Important Math

Power calculations, orbit updates, routing decisions, and HPRP gates must have tests.

## 12.5 Avoid False Precision

This is a conceptual simulation. Do not pretend rough assumptions are exact engineering truth.

## 12.6 Keep Outputs Reproducible

The same config should produce the same result unless randomness is deliberately introduced.

## 12.7 No Real Hardware Instructions

The project must remain a virtual modeling and simulation project.

---

# 13. Full Development Plan

Codex must create:

```text
docs/08_development_plan.md
```

With the following phased plan.

## Phase 0 — Project Bootstrap

Goal: create the folder structure, baseline config, README, docs, and empty Python modules.

Tasks:

1. create folder structure
2. create `requirements.txt`
3. create `README.md`
4. create `config/baseline_config.json`
5. create all docs files
6. create all `src/` module stubs
7. create all test stubs
8. create `.gitkeep` in outputs

Acceptance criteria:

- project folder exists
- all expected files exist
- `python main.py` runs without crashing, even if output is minimal

## Phase 1 — Static Power Chain Calculator

Goal: build a static calculator for one route.

```text
Helios → Aphrodite → Gaia → optional Rectenna
```

Tasks:

1. load baseline config
2. calculate Helios raw solar input
3. calculate Helios electrical power
4. calculate Helios laser output
5. calculate Aphrodite received/converted/retransmitted power
6. calculate Gaia received/orbit-delivered power
7. calculate optional ground-delivered power
8. print results
9. write results to summary report

Acceptance criteria:

- static power chain returns numeric output
- output includes Earth-orbit delivered power
- output includes optional ground delivered power
- unit tests verify the math

## Phase 2 — Node Classes

Goal: create Python classes for each node type.

Required classes in `src/nodes.py`:

- `BaseNode`
- `HeliosCollector`
- `AphroditeRelay`
- `GaiaReceiver`
- `RectennaSite`

Acceptance criteria:

- nodes can be instantiated from config
- nodes return `NODE_STATUS`-like dictionaries
- tests verify node initialization

## Phase 3 — Simplified Orbit Model

Goal: create circular orbit updates.

Tasks:

1. define orbital zones
2. assign satellites initial angular positions
3. update positions by time step
4. calculate angular separation
5. determine if a link is geometrically eligible

Acceptance criteria:

- positions update correctly over time
- angular separation works across 0/360 boundary
- link eligibility can be tested
- tests verify orbit math

## Phase 4 — HPRP Gate Simulation

Goal: create simplified HPRP gate checks.

Required gates:

1. identity gate
2. route gate
3. geometry gate
4. receiver readiness gate
5. thermal gate
6. emergency channel gate

Acceptance criteria:

- route fails when node is offline
- route fails when geometry invalid
- route fails when thermal state is unsafe
- route passes when all conditions are valid
- tests cover pass and fail cases

## Phase 5 — Routing Engine

Goal: select the best available route.

Tasks:

1. generate possible Helios → Aphrodite → Gaia routes
2. score each route
3. filter invalid routes through HPRP gates
4. select highest-scoring route
5. track current active route

Suggested score:

```text
route_score =
expected_power_kw
× geometry_quality
× thermal_margin_factor
× reliability_factor
```

Acceptance criteria:

- route engine selects a valid route
- route engine avoids unsafe nodes
- route engine returns no route if all routes are invalid
- tests verify route selection

## Phase 6 — Simulation Loop

Goal: run a 30-day simulation using 1-hour time steps.

At each time step:

1. update orbital positions
2. update node statuses
3. identify valid routes
4. select best route
5. run HPRP gate checks
6. calculate power flow
7. update thermal states
8. log active route
9. log delivered power
10. trigger handoff if needed

Acceptance criteria:

- `python main.py` runs a full 30-day simulation
- output files are created
- event log includes route selections
- power results include delivered power over time

## Phase 7 — Handoff Logic

Goal: switch from one active route to another when needed.

Handoff triggers:

- geometry window closing
- route score drops below threshold
- thermal state reaches Orange
- better route becomes available
- fault occurs

Acceptance criteria:

- simulation records handoff events
- old route ramps down conceptually
- new route becomes active
- delivered power continuity is tracked

## Phase 8 — Failure Scenarios

Goal: add basic failures.

Required failures:

1. Helios overheating
2. Aphrodite receiver overload
3. Gaia beam lock lost
4. Ground site safety violation
5. Node communication loss

Acceptance criteria:

- failures can be triggered deterministically
- simulation responds safely
- event log records fault and response
- unsafe routes are not used

## Phase 9 — Reporting

Goal: generate understandable outputs.

Required outputs:

```text
outputs/event_log.csv
outputs/power_results.csv
outputs/summary_report.txt
```

Summary report must include:

- simulation duration
- number of nodes
- total energy delivered to orbit
- total energy delivered to ground if enabled
- average delivered power
- number of route handoffs
- number of fault events
- best-performing route
- major limitations

## Phase 10 — Optional Dashboard

This is not required for the first build.

Future dashboard may use:

- Streamlit
- Plotly
- pandas
- matplotlib

Dashboard views:

- active route
- power delivered over time
- satellite thermal states
- event log
- simplified orbit plot

---

# 14. Simulation Design Details

Codex must create:

```text
docs/09_simulation_design.md
```

It should include the following.

## 14.1 Simulation Time

```text
1 time step = 1 simulated hour
Simulation length = 30 days
Total steps = 720
```

## 14.2 Orbit Update Formula

```text
angle(t) = initial_angle + orbital_speed × elapsed_time
orbital_speed = 360 degrees / orbital_period
```

Use modulo 360.

## 14.3 Angular Separation

The angular separation between two nodes should be the smallest distance between angles.

Example:

```text
angle A = 350°
angle B = 10°
separation = 20°
```

## 14.4 Link Eligibility

For v0.1:

```text
Mercury → Venus link allowed if angular separation <= max_link_angle_deg
Venus → Earth link allowed if angular separation <= max_link_angle_deg
```

Default:

```text
max_link_angle_deg = 45
```

This is simplified and should be clearly documented as a placeholder model.

## 14.5 Power Flow

Power flow should use the values in `baseline_config.json`.

The first model should use deterministic math, not random values.

## 14.6 Thermal Model

Use simplified thermal states.

Thermal states:

- Green
- Yellow
- Orange
- Red
- Black

Thermal rules may be simple in v0.1:

- active transmitting/receiving reduces margin
- idle recovers margin
- Orange triggers handoff preparation
- Red blocks route
- Black forces Safe Mode

## 14.7 Event Logging

Every important action should create an event log record.

Suggested fields:

```text
timestamp_step
sim_day
sim_hour
event_type
route_id
source_node
relay_node
receiver_node
ground_site
message
severity
```

## 14.8 Power Results Logging

Suggested fields:

```text
timestamp_step
sim_day
sim_hour
active_route_id
helios_node
aphrodite_node
gaia_node
orbit_power_kw
ground_power_kw
route_score
```

---

# 15. Testing Plan

Codex must create:

```text
docs/10_testing_plan.md
```

The testing plan should include:

## 15.1 Power Tests

Test:

- Helios raw solar power calculation
- Helios laser output calculation
- Aphrodite relay output calculation
- Gaia orbit delivery calculation
- ground delivery calculation

## 15.2 Orbit Tests

Test:

- angular speed calculation
- position update
- modulo 360 behavior
- angular separation across 0/360 boundary
- link eligibility

## 15.3 HPRP Tests

Test:

- route passes when all gates pass
- route fails when node identity invalid
- route fails when geometry invalid
- route fails when receiver thermal state is unsafe
- route fails when emergency channel unavailable

## 15.4 Routing Tests

Test:

- best route selected
- unsafe route ignored
- no route returned when all invalid
- route score changes with thermal factor

## 15.5 Simulation Tests

Test:

- simulation initializes
- simulation runs one step
- simulation runs full duration
- output files are generated
- event log is not empty

---

# 16. Codex Execution Instructions

Codex should proceed in this exact order.

1. Create the project folder structure.
2. Create all reference docs using this master plan.
3. Create baseline config.
4. Create Python module stubs.
5. Implement config loader.
6. Implement static power chain calculator.
7. Add tests for power calculations.
8. Implement node classes.
9. Implement orbit model.
10. Implement HPRP gates.
11. Implement routing engine.
12. Implement simulation loop.
13. Implement reporting outputs.
14. Run tests.
15. Run simulation.
16. Generate summary report.
17. Update README with run instructions and current limitations.

---

# 17. README Requirements

Codex must create a README with:

1. project description
2. warning that this is a conceptual simulation
3. folder structure
4. setup instructions
5. how to run the simulation
6. how to run tests
7. what outputs are generated
8. current limitations
9. future roadmap

Suggested commands:

```bash
python -m venv .venv
pip install -r requirements.txt
python main.py
pytest
```

---

# 18. requirements.txt

Use a simple starting dependency list:

```text
pandas
pytest
```

Optional later:

```text
matplotlib
streamlit
plotly
```

Do not include optional dashboard dependencies in v0.1 unless dashboard work begins.

---

# 19. Code Quality Requirements

Codex must write Python code that is:

- simple
- readable
- modular
- testable
- documented with concise comments where helpful
- not over-engineered
- runnable from `main.py`

Avoid:

- unnecessary abstractions
- hidden global state
- hardcoded config values outside config/defaults
- pretending the model is more accurate than it is
- adding real-world hardware instructions

---

# 20. Safety Boundary

This project must remain a conceptual simulation.

Codex must not create instructions for building real power-beaming hardware, weapons, or unsafe physical systems.

Allowed:

- virtual models
- simplified simulations
- documentation
- fictional/conceptual mission design
- high-level engineering assumptions
- software architecture
- power-flow math

Not allowed:

- construction instructions for real high-power beam devices
- targeting systems for harmful use
- weaponization
- unsafe hardware details

---

# 21. First Milestone Codex Should Complete

The first concrete milestone is:

## Milestone 1: Project Bootstrap + Static Power Calculator

Codex should complete:

1. folder structure
2. all docs files
3. baseline config
4. `src/config_loader.py`
5. `src/power.py`
6. `main.py`
7. `tests/test_power.py`
8. a successful static power calculation
9. summary output printed to console
10. summary report written to `outputs/summary_report.txt`

The static power calculator should calculate:

```text
Helios collected solar power
Helios electrical power
Helios laser output
Aphrodite received power
Aphrodite outbound laser power
Gaia delivered Earth-orbit power
Optional ground delivered power
```

---

# 22. First Milestone Acceptance Criteria

Milestone 1 is complete when:

```text
python main.py
```

Runs successfully and prints a readable power-chain summary.

And:

```text
pytest
```

Runs successfully.

And:

```text
outputs/summary_report.txt
```

Exists and contains the static power chain results.

---

# 23. Suggested First Implementation Logic

In `src/power.py`, Codex should implement pure functions first.

Suggested functions:

```python
def calculate_helios_power(
    solar_intensity_w_m2,
    collector_area_m2,
    solar_efficiency,
    conditioning_efficiency,
    laser_efficiency,
):
    pass

def calculate_aphrodite_relay(
    incoming_laser_kw,
    beam_capture_efficiency,
    receiver_efficiency,
    buffer_efficiency,
    retransmit_efficiency,
):
    pass

def calculate_gaia_orbit_delivery(
    incoming_laser_kw,
    beam_capture_efficiency,
    receiver_efficiency,
    conditioning_efficiency,
):
    pass

def calculate_ground_delivery(
    orbit_power_kw,
    microwave_conversion_efficiency,
    microwave_capture_efficiency,
    rectenna_conversion_efficiency,
):
    pass

def calculate_full_power_chain(config):
    pass
```

The functions should return dictionaries with clear values.

---

# 24. Suggested First Output Format

Example console output:

```text
Helios Relay Network — Static Power Chain v0.1

Helios Collector:
- Collector area: 1,500 m²
- Raw solar input: XXXXX kW
- Electrical power: XXXXX kW
- Laser output: XXXXX kW

Aphrodite Relay:
- Captured input: XXXXX kW
- Converted/buffered power: XXXXX kW
- Outbound laser power: XXXXX kW

Gaia Receiver:
- Captured input: XXXXX kW
- Delivered Earth-orbit power: XXXXX kW

Ground Delivery:
- Delivered ground power: XXXXX kW

Notes:
- This is a conceptual first-pass model.
- Losses are based on baseline_config.json assumptions.
```

---

# 25. Full Project Roadmap After Milestone 1

After Milestone 1:

## Milestone 2

Node classes.

## Milestone 3

Orbit model.

## Milestone 4

HPRP gates.

## Milestone 5

Route scoring.

## Milestone 6

30-day simulation loop.

## Milestone 7

Handoff logic.

## Milestone 8

Failure scenarios.

## Milestone 9

Reports and charts.

## Milestone 10

Optional dashboard.

---

# 26. Final Instruction to Codex

Codex should begin by creating the full project scaffold and reference documents.

Then Codex should implement Milestone 1 only.

Do not attempt the entire project in one pass.

Work in professional, testable increments.

The immediate deliverable is:

```text
A runnable Python project with complete documentation scaffolding and a working static power-chain calculator.
```

---

# 27. Important Tone and Project Philosophy

This project should be treated seriously but honestly.

Use language like:

- conceptual
- first-pass
- simplified model
- virtual prototype
- simulation assumption
- placeholder physics
- future refinement required

Avoid language like:

- proven
- ready to build
- exact
- physically finalized
- deployment-ready

The correct standard is:

```text
Professional conceptual engineering simulation.
```

---

# 28. Summary

The Helios Relay Network virtual project begins with a simple but powerful idea:

```text
Can we model a future interplanetary energy network where inner-solar collectors route power through relay satellites toward Earth?
```

The first version should answer this through software, not hardware.

The orchestrator and agent team should create:

1. clean documentation
2. safe assumptions
3. modular Python code
4. repeatable calculations
5. route simulation
6. event logs
7. future-ready architecture

The first Codex task is to create the project scaffold and complete the static power-chain calculator.
