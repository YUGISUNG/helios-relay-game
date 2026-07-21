# Technical Concept

## Purpose

Helios Relay Simulator is a conceptual modeling prototype for communicating the flow of solar energy through a relay network. The current implementation favors visible system stages, simplified losses, and repeatable scenario data over real-world hardware fidelity.

## System Zones

- Sun
- Mercury Zone
- Venus Zone
- Earth Orbit
- Ground Rectenna

## Energy Flow

1. Solar energy is captured by a collector operating in a Mercury-zone demonstration lane.
2. The simulator applies collection and thermal losses before an outbound relay transfer stage.
3. A Venus-zone relay models transfer continuity and pointing quality.
4. An Earth-orbit receiver models routed arrival power before atmospheric downlink conversion.
5. A ground rectenna and grid handoff stage model the final usable-output result.

## Baseline Assumptions

- Values are simplified conceptual simulation values.
- The baseline uses one relay chain with stage losses shown explicitly.
- Beam integrity is presented as a demo metric, not an operational beam-control specification.
- Earth delivery is modeled as a final microwave conversion and rectenna/grid stage.
- Scenario data exists to support repeatable visual demonstration and documentation.

## Current Simulation Metrics

The loss model lives in [`simulations/baseline-scenario.json`](../simulations/baseline-scenario.json) and is loaded directly by `game.js` at runtime — the demo and this document share one source of truth. Worked example at the demo's minimum control thresholds (see the file's `controlAssumptions` and `computedExample` fields):

| Metric | Value |
| --- | ---: |
| Solar capture | 1,800 MW |
| Delivered output | ~386 W |
| End-to-end efficiency | ~0.0000214% |
| Beam integrity | ~0.0000389% |

## Loss Model

| Loss category | Basis | Note |
| --- | --- | --- |
| Collection gap | illustrative | Driven by the array-angle control; not derived from a specific collector design. |
| Thermal rejection | illustrative | Driven by the radiator control; not derived from a thermal-system model. |
| Mercury laser conversion | illustrative | Placeholder 9% conversion loss; real photovoltaic-to-laser stages run 40-60%. |
| **Beam divergence (interplanetary hop)** | **grounded** | Diffraction-limited spreading, see derivation below. Dominates every other stage combined. |
| Relay pointing | illustrative | Driven by the relay-alignment control. |
| Earth transfer | illustrative | Placeholder 8% loss for the Venus-to-Earth hop; does not yet apply the diffraction model below (flagged follow-up). |
| Microwave conversion | illustrative | Driven by the downlink-frequency control (91/94/96% by mode). |
| Rectenna | illustrative | Placeholder 11% loss; real rectennas demonstrate 80-90%+ at microwave frequencies. |
| Grid handoff | illustrative | Placeholder 6% conditioning/grid-tie loss. |

Each stage in the JSON carries a `basis` tag (`grounded` or `illustrative`) and a `note` explaining what it is and is not derived from. The interactive demo surfaces both directly in the efficiency review panel — nothing is hidden behind an unlabeled constant.

### Beam divergence derivation

Any transmitted beam spreads geometrically. For a diffraction-limited circular aperture, the divergence half-angle follows the Rayleigh criterion:

```
θ ≈ 1.22 · λ / D_t
```

Spot diameter at distance `L`:

```
spot ≈ 2.44 · λ · L / D_t
```

Captured fraction at a receiver aperture `D_r` (uniform-illumination approximation):

```
fraction ≈ min(1, (D_r / spot)²)
```

The baseline scenario models the Mercury-zone-to-Venus-zone hop at **0.4 AU** with **1064 nm** light and **10 m** transmit/receive apertures — already a large, near-term-optimistic assumption (JWST's 6.5 m primary mirror is the largest optical aperture ever flown). At those numbers, the spot is roughly **15 km wide** by the time it arrives, and a 10 m receiver captures on the order of **0.00004%** of the transmitted power. This one stage loses more power than every other stage in the table combined.

**Why real programs don't attempt this:** Caltech's Space Solar Power Project, JAXA's power-beaming demonstrations, and ESA's Solaris initiative all beam power from **Earth orbit to the ground** — a range of hundreds of km (LEO) to about 36,000 km (GEO), not the tens of millions of km between planetary zones — and they use **microwave phased arrays**, not optical lasers. Phased arrays can be electronically steered and coherently combined with today's RF electronics, which keeps the ground footprint tight at real-world ranges; doing the equivalent at optical frequencies (locking many emitters to nanometer-scale phase precision) is still an open research problem, and no space program has deployed anything close to the 100s-of-meters-to-km-scale aperture that would be needed to make an interplanetary optical relay close. This is the single largest open architecture question in the Helios concept, not a rounding error.

## Limitations

- The prototype is not a hardware design model.
- The simulator does not validate orbital mechanics, thermal systems, atmospheric propagation, beam-control systems, or grid interconnection.
- Metrics are scenario values for demonstration and comparison, not deployment predictions.
- The current browser experience focuses on one guided route and a small number of interactive controls.
- The beam-divergence model uses a fixed 0.4 AU hop distance as a simplification; real Mercury-Venus separation varies roughly 0.3-1.1 AU with orbital phase, which this version does not account for.
- The Venus-to-Earth hop still uses a flat illustrative loss percentage rather than the same diffraction model applied to the Mercury-to-Venus hop — flagged as follow-up hardening work, not yet done.
- Eight of the nine loss stages remain illustrative placeholders, not derived from cited devices or designs. The beam-divergence stage is the only one grounded in a real formula so far.

## Future Technical Improvements

- Apply the diffraction model to the Venus-to-Earth hop as well
- Scenario loading and side-by-side comparison in the live demo
- Ground the remaining illustrative stages in cited real-world figures (photovoltaic/laser conversion, rectenna efficiency, atmospheric transmission windows)
- Sensitivity analysis for loss stages and received-power outcomes
- Optimization experiments across relay-chain parameters
- Research review hooks for documented model validation boundaries
