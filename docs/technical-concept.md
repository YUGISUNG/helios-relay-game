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
| Delivered output | ~77 µW |
| End-to-end efficiency | ~4×10⁻¹²% |
| Beam integrity | ~0.0000389% |

## Loss Model

| Loss category | Basis | Note |
| --- | --- | --- |
| Collection gap | illustrative | Driven by the array-angle control; not derived from a specific collector design. |
| Thermal rejection | illustrative | Driven by the radiator control; not derived from a thermal-system model. |
| Mercury laser conversion | illustrative | Placeholder 9% conversion loss; real photovoltaic-to-laser stages run 40-60%. |
| **Beam divergence (Mercury→Venus hop)** | **grounded** | Diffraction-limited spreading, see derivation below. Dominates every other stage combined. |
| Relay pointing | illustrative | Driven by the relay-alignment control. |
| **Beam divergence (Venus→Earth hop)** | **grounded** | Same diffraction physics applied to the longer 0.6 AU leg. A second, independent near-total loss. |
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

The baseline scenario applies this to **both** interplanetary hops, using **1064 nm** light and **10 m** transmit/receive apertures throughout — already a large, near-term-optimistic assumption (JWST's 6.5 m primary mirror is the largest optical aperture ever flown):

- **Mercury→Venus hop, 0.4 AU:** spot is roughly **15 km wide** on arrival; a 10 m receiver captures on the order of **0.00004%** of the transmitted power.
- **Venus→Earth hop, 0.6 AU:** spot is roughly **23 km wide** on arrival; a 10 m receiver captures on the order of **0.00002%** of the transmitted power.

These two losses are independent and multiply. Combined with the rest of the chain, a scenario that started at 1,800 MW delivers on the order of **77 microwatts** — not a rounding error, a fraction so small it is arguably undeliverable by any practical measure. This is the headline Phase 1 finding: **a two-hop interplanetary optical relay does not close at near-term aperture sizes.** Tuning the illustrative stages (collection angle, thermal margin, relay pointing, conversion efficiency) cannot fix this; they are all multiplicative fine print next to a ~10⁻⁷ retained fraction per hop.

**Why real programs don't attempt this:** Caltech's Space Solar Power Project, JAXA's power-beaming demonstrations, and ESA's Solaris initiative all beam power from **Earth orbit to the ground** — a range of hundreds of km (LEO) to about 36,000 km (GEO), not the tens of millions of km between planetary zones — and they use **microwave phased arrays**, not optical lasers. Phased arrays can be electronically steered and coherently combined with today's RF electronics, which keeps the ground footprint tight at real-world ranges; doing the equivalent at optical frequencies (locking many emitters to nanometer-scale phase precision) is still an open research problem, and no space program has deployed anything close to the 100s-of-meters-to-km-scale aperture that would be needed to make even a single interplanetary optical hop close, let alone two in series. This is the single largest open architecture question in the Helios concept, not a rounding error — and it is worth deciding early whether the multi-hop interplanetary relay is the right architecture to keep modeling, versus an Earth-orbit-to-ground design closer to what every funded real program has converged on.

## Limitations

- The prototype is not a hardware design model.
- The simulator does not validate orbital mechanics, thermal systems, atmospheric propagation, beam-control systems, or grid interconnection.
- Metrics are scenario values for demonstration and comparison, not deployment predictions.
- The current browser experience focuses on one guided route and a small number of interactive controls.
- The beam-divergence model uses fixed hop distances (0.4 AU, 0.6 AU) as a simplification; real Mercury-Venus and Venus-Earth separations vary substantially with orbital phase, which this version does not account for.
- Seven of the nine loss stages remain illustrative placeholders, not derived from cited devices or designs. Only the two beam-divergence stages are grounded in a real formula so far.
- The Mercury-laser-conversion stage in particular is likely understated: it models only the electrical-to-laser conversion step (9% loss) and does not yet account for photovoltaic solar-to-electric conversion, where real space-qualified multi-junction cells run ~30-34% efficient. Grounding this stage properly would substantially increase, not decrease, total losses.

## Future Technical Improvements

- Decide whether the two-hop interplanetary relay architecture survives the beam-divergence finding above, or whether the concept should pivot toward an Earth-orbit-to-ground geometry
- Ground the remaining illustrative stages in cited real-world figures (photovoltaic conversion, laser wall-plug efficiency, rectenna efficiency, atmospheric transmission windows)
- Scenario loading and side-by-side comparison in the live demo
- Sensitivity analysis for loss stages and received-power outcomes
- Optimization experiments across relay-chain parameters
- Research review hooks for documented model validation boundaries
