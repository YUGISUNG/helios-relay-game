> Historical presentation retained with the recovered calculator. Figures and technical assertions are not current validated results. Use the root README and generated reports for the current release.

---
marp: true
theme: default
size: 16:9
paginate: true
header: Helios Relay Network
footer: Conceptual simulation — not flight hardware
math: mathjax
---

<!-- _class: lead -->
# Helios Relay Network
## A virtual interplanetary solar relay for Earth-orbit and ground delivery

**Dissertation-style defense deck** · Software artifact + documentation corpus  
Repository: `helios-relay-network` · Deterministic time-stepped simulation

---

# Agenda

1. Motivation and positioning (SBSP, stepping-stone architectures)
2. System concept and operational assumptions
3. Mathematical models: power, geometry, thermal, routing score
4. **Helios Power Routing Protocol (HPRP)** as a safety-oriented control layer
5. Simulation methodology and implementation map
6. Empirical results from the baseline configuration
7. Validation strategy (pytest), reproducibility, limitations
8. Epistemic stance, ethics, and future research directions

---

# Scientific motivation

- **Space-based solar power (SBSP)** remains attractive for continuous insolation but faces launch mass, thermal, and logistics constraints at scale.
- A **modular relay** that harvests high flux in the inner solar system and stages energy toward Earth-region receivers is a **hypothesis-level architecture**, not a committed program.
- This project asks: *Can a reproducible software model expose trade-offs among constellation sizing, geometry placeholders, protocol gates, and delivered energy?*

---

# Positioning: Kardashev framing (conceptual)

- Type II civilization narratives often assume **Dyson-class** infrastructure.
- A **Mercury-region → Venus-region → Earth-region** relay can be read as a **disciplined stepping stone**: smaller capitalized structure, explicit bottlenecks (thermal, pointing, conversion), testable in silico.
- We **do not** claim astrodynamic fidelity or deployment readiness.

---

# End-to-end architecture (schematic)

![width:880px](figures/fig_architecture.png)

**Modes:** laser power transfer (inner legs), optional microwave downlink to rectenna (conceptual safety perimeter assumed).

---

# Baseline constellation (configuration-driven)

| Class | Count | Role |
|------|-------|------|
| Helios | 12 | Collect / convert / laser transmit |
| Aphrodite | 12 | Receive / buffer / retransmit |
| Gaia | 3 | Receive / orbit bus / optional microwave |
| Rectenna | 1 | Ground capture + conversion |

**Simulation horizon:** 30 days, $\Delta t = 1\,\mathrm{h}$ → **720 steps** (discrete-time dynamical system).

---

# Static power chain (nominal string)

Sequential efficiencies from `baseline_config.json` (illustrative link budget):

$$
P_{\mathrm{raw}} \approx \frac{I_\odot \, A}{1000}\,\mathrm{kW},\quad
P_{\mathrm{elec}} = P_{\mathrm{raw}} \eta_{\mathrm{pv}} \eta_{\mathrm{cond}}
$$

$$
P_{\mathrm{laser,H}} = P_{\mathrm{elec}} \eta_{\mathrm{laser}}, \qquad
\text{Aphrodite / Gaia: capped products of receiver and buffer terms}
$$

**Ground path:** microwave conversion × atmospheric capture × rectenna efficiency (toy model).

---

# Orbit and link geometry (v0.1 placeholder)

Angular advance per step (coplanar circular toy):

$$
\theta_k(t+\Delta t) = \theta_k(t) + \frac{360^\circ}{T_k}\cdot\frac{\Delta t}{24\,\mathrm{h}} \pmod{360^\circ}
$$

**Link eligibility** (Mercury–Venus leg, Venus–Earth leg):

$$
\text{eligible}(i,j) \iff \delta(\theta_i,\theta_j) \le \theta_{\max}
$$

where $\delta$ is **minor arc** separation (handles wrap at $0^\circ/360^\circ$).

---

# Toy constellation snapshot (polar)

![width:520px](figures/fig_polar_step_0.png)

Three annuli distinguish **Helios**, **Aphrodite**, **Gaia** populations — **not** a physical ephemeris.

---

# Mid-horizon geometry (step 360)

![width:520px](figures/fig_polar_step_360.png)

Same model at $t = 360\,\mathrm{h}$: relative phasing drives geometry quality factors on each candidate route.

---

# Route enumeration and scoring

- **Candidate set:** Cartesian product $|\mathcal{H}|\times|\mathcal{A}|\times|\mathcal{G}| = 12\times 12\times 3 = 432$ routes.
- **Geometry quality:** product of leg qualities $q_1 q_2$ derived from angular separation vs. $\theta_{\max}$.
- **Delivered power (toy):** nominal static-chain orbit/ground power **scaled by** geometry; **thermal margin factor** scales the **score** (see `routing.score_route`).

---

# Route stickiness (anti-flapping)

Incumbent route is retained when HPRP-valid and competitive vs. global best:

- `stickiness_factor` (default 0.99 in baseline)
- `stickiness_min_orbit_power_fraction` (default 0.88)

**Interpretation:** hysteresis in discrete control — analogous to handover margins in cellular networks (metaphor only).

---

# HPRP: gate structure (safety-first simulation)

Power is **credited only if** `check_hprp_gates` returns true:

1. Emergency channel available  
2. Identity / authentication flags on nodes  
3. Geometry (both legs)  
4. Receiver overload / beam lock (Gaia)  
5. Thermal block states  
6. Ground safety (rectenna online + safe)

**Formal view:** conjunction of predicates over node and environment state.

---

# Thermal model (simplified)

- Discrete **margin** percentages; **Green → Yellow → Orange → Red → Black** ladder.
- **Active** nodes on the energized path incur hourly drains; **idle** nodes recover margin.
- **Orange** biases handoff; **Red / Black** block routing (see `thermal_blocks_route`).

---

# Failure injection (deterministic schedule)

`config.failures.schedule` supports:

- `helios_overheat`, `aphrodite_overload`, `gaia_beam_lock`, `ground_safety`, `comm_loss`, `emergency_channel_loss`

Each fault maps to **state mutations** + **FAULT** event log entry — supports counterfactual runs for resilience studies.

---

# Simulation loop (per time step)

1. Apply scheduled faults  
2. Advance all node angles  
3. Select best HPRP-feasible route + stickiness resolution  
4. Re-verify HPRP; log denies  
5. Detect route start / handoff / end  
6. Accumulate energy; append power row  
7. Thermal: idle recovery + active drains  

**Complexity per step:** $O(|\mathcal{R}|)$ with fixed $|\mathcal{R}|=432$ — acceptable for research prototyping.

---

# Implementation map (repository)

| Concern | Module |
|--------|--------|
| Config | `config_loader.py`, `baseline_config.json` |
| Power | `power.py` |
| Nodes | `nodes.py` |
| Orbit | `orbit.py` |
| HPRP | `hprp.py` |
| Routing | `routing.py` |
| Dynamics | `simulation.py` |
| Outputs | `reporting.py`, `events.py` |

**Tests:** `pytest` across power, orbit, HPRP, routing, simulation, failures.

---

# Empirical results — power vs. time

![width:1000px](figures/fig_power_timeseries.png)

**Observation:** smooth modulation from **geometry scaling** on the active triple; ground power tracks rectenna assumptions.

---

# Empirical results — route score

![width:1000px](figures/fig_route_score.png)

Score couples **delivered power proxy** with **thermal margin factor** — interpret as a **scalarized multi-objective** ranking, not a welfare-optimal policy.

---

# Integrated energy (30 d baseline)

![width:560px](figures/fig_energy_bars.png)

Compare to **static** single-string summary in `summary_report.txt` for nominal vs. **time-averaged** delivered power under geometry.

---

# Static vs. dynamic (from latest `summary_report.txt`)

- **Nominal static Gaia orbit power:** ~11.7 kW (single representative chain, full geometry factor = 1)
- **Time-averaged orbit power:** ~8.34 kW (720 h, geometry + protocol + handoffs)
- **Handoffs (non-empty → non-empty):** 2 (baseline schedule has **no** faults)

**Best route by orbit energy:** example from run — see report for id.

---

# Validation and reproducibility

- **Unit tests** on closed-form power identities, angular separation edge cases, HPRP pass/fail, routing selection, end-to-end simulation stats.
- **Determinism:** no stochastic draws in baseline loop → **bit-reproducible** trajectories given fixed config.
- **Traceability:** assumptions documented in `docs/00`–`10` (requirements, ConOps, HPRP, simulation design, testing plan).

---

# Limitations (explicit)

- **Coplanar circular** orbits — not CR3BP, light-time, or occultation.
- **No** diffraction, adaptive optics, or atmospheric channel for laser legs.
- **HPRP** is a **predicate suite**, not a formal verified protocol semantics.
- **Thermal** is lumped margin, not finite-element physics.

---

# Ethics and scope boundary

- **Virtual engineering only:** repository disclaims hardware build instructions for high-power beams.
- Language calibrated to **conceptual**, **first-pass**, **placeholder** physics — avoids false precision.
- Suitable for **systems research**, **education**, and **agent-orchestrated** documentation workflows (`helios_relay_codex_orchestrator_master_plan.md`).

---

# Future work (selected)

- Ephemeris-based geometry; occultation / range constraints  
- Multi-objective routing (Pareto front over power vs. thermal vs. risk)  
- Uncertainty quantification (parametric sweeps, Monte Carlo)  
- Optional **Phase 10** dashboard (Streamlit / Plotly) for interactive exploration  
- Formal methods subset on HPRP state machine (speculative)

---

# Animated timeline (GIF asset)

![width:720px](figures/anim_orbit_power.gif)

**Use:** embed in HTML/PDF exports or record as B-roll when producing narrated video.

---

# Primary references (this corpus)

- `docs/00_project_overview.md` … `10_testing_plan.md`
- `helios_relay_codex_orchestrator_master_plan.md`
- Source: `src/*.py` · **Outputs:** `outputs/*.csv`, `summary_report.txt`

---

<!-- _class: lead -->
# Thank you / Q&A

**Run simulation:** `python main.py`  
**Run tests:** `python -m pytest`  
**Regenerate figures:** `python presentation/generate_figure_assets.py`  
**Deck export:** Marp for VS Code (`Ctrl+Shift+P` → Marp: Export Slide Deck)
