# Technical Concept

## Purpose

Helios Relay Simulator is a conceptual modeling prototype for communicating the flow of solar energy through a relay network. The current implementation favors visible system stages, simplified losses, and repeatable scenario data over real-world hardware fidelity.

## System Zones

- Sun
- Mercury Zone
- Earth Orbit
- Ground Rectenna

An earlier version of this concept routed through an intermediate Venus Zone relay (two laser hops: Mercury→Venus, then Venus→Earth). A four-discipline technology-gap analysis ([`docs/tech-gaps/`](./tech-gaps/)) proved that splitting a fixed total distance into more hops always compounds diffraction loss worse than one direct hop, for any aperture — so the Venus relay was removed in favor of a single direct Mercury-to-Earth hop. See [`docs/tech-gaps/synthesis.md`](./tech-gaps/synthesis.md) for the full reasoning.

## Energy Flow

1. Solar energy is captured by a collector operating in a Mercury-zone demonstration lane.
2. The simulator applies collection and thermal losses, then models solar-to-electric (photovoltaic) and electrical-to-laser conversion before transmission.
3. The collector transmits a single direct laser hop across interplanetary space to an Earth-orbit receiver, modeled with real diffraction physics.
4. The Earth-orbit receiver models pointing/acquisition accuracy before atmospheric downlink conversion.
5. A ground rectenna and grid handoff stage model the final usable-output result.

## Baseline Assumptions

- Values are simplified conceptual simulation values, except where a stage is explicitly marked `basis: grounded`.
- The baseline uses one direct relay hop with stage losses shown explicitly.
- Beam integrity is presented as a demo metric, not an operational beam-control specification.
- Earth delivery is modeled as a final microwave conversion and rectenna/grid stage.
- Scenario data exists to support repeatable visual demonstration and documentation.
- This scenario represents a **candidate future architecture** requiring specific, named technology advances (see below), not a system that could be built today.

## Current Simulation Metrics

The loss model lives in [`simulations/baseline-scenario.json`](../simulations/baseline-scenario.json) and is loaded directly by `game.js` at runtime — the demo and this document share one source of truth. Worked example at the demo's minimum control thresholds (see the file's `controlAssumptions` and `computedExample` fields):

| Metric | Value |
| --- | ---: |
| Solar capture | 1,800 MW |
| Delivered output | ~33 MW |
| End-to-end efficiency | ~1.9% |
| Beam integrity | ~34% |

This is a dramatically different result from the earlier two-hop model, which delivered ~77 microwatts (~4×10⁻¹²% efficiency) — a result so small it wasn't a tuning problem, it was a "this architecture doesn't work" finding. Cutting to a single hop and assuming a genuinely large (500 m) coherently-phased optical array is built closes the link to a meaningful, non-trivial efficiency. That array is the one piece of this chain that still requires a real, undemonstrated technology breakthrough — see the Loss Model and Gap Status sections below.

## Loss Model

| Loss category | Basis | Note |
| --- | --- | --- |
| Collection gap | illustrative | Driven by the array-angle control; not derived from a specific collector design. |
| Thermal rejection | illustrative | Driven by the radiator control; not derived from a thermal-system model. |
| **Solar-to-electric (PV)** | **grounded** | Real space-qualified triple-junction cells run ~30-32% efficient (AM0, BOL); this step was previously missing from the model entirely. |
| **Electrical-to-laser conversion** | **grounded** | Real high-beam-quality (near-diffraction-limited) laser wall-plug efficiency runs 25-40%, not the 50-80%+ sometimes quoted for lower-beam-quality lasers. |
| **Beam divergence (Mercury→Earth direct hop)** | **grounded** | Diffraction-limited spreading, see derivation below. The one stage requiring a genuine technology breakthrough, not an extrapolation. |
| Earth-orbit receiver pointing | illustrative | Driven by the relay-alignment control; represents pointing accuracy at the single hop's endpoint. |
| **Microwave conversion** | **grounded** | Real magnetron/klystron DC-to-RF transmit-side conversion runs 65-80%. |
| **Rectenna** | **grounded** | William C. Brown's own historical demonstrations (82-84%) and the modern lab record (90.6%); real flight hardware (Caltech MAPLE, 2023) only achieved ~40%. |
| **Grid handoff** | **grounded** | Modern utility-scale grid-tie inverters, 94-98%. The best-grounded stage in the whole chain. |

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

The single Mercury-to-Earth hop uses **1064 nm** light, a **500 m** coherently-phased sparse optical array (transmit and receive), and the **typical** hop distance of **1.077 AU** from a full orbital-mechanics analysis (real distance varies 0.6-1.4 AU over a ~124-day synodic cycle; see [`docs/tech-gaps/orbital-architecture.md`](./tech-gaps/orbital-architecture.md)). At the typical distance, retained fraction is **~35.7%**; at worst-case (1.4 AU, non-blackout) geometry it drops to **~21.1%** — see [`simulations/failure-scenario.json`](../simulations/failure-scenario.json) for that case.

500 m is not a monolithic mirror — nothing close to that size has ever been built as one piece (JWST's 6.5 m primary is the largest optical aperture ever flown, roughly 77x smaller in diameter). It is a **sparse, coherently-phased array of ~3,100 elements** (~4 m each, ~20% fill factor). This is the one loss stage in the entire model that requires a genuine technology breakthrough rather than an extrapolation of existing hardware: best demonstrated true coherent laser beam combining today is ~100 elements at ~10 kW combined power; this design needs ~3,100 elements at ~400 kW each, phase-locked in real time across a non-rigid, free-flying ~500 m structure. See [`docs/tech-gaps/coherent-optics.md`](./tech-gaps/coherent-optics.md) and [`docs/tech-gaps/space-structures.md`](./tech-gaps/space-structures.md) for the full array design and physical-realization analysis.

**Why real programs don't attempt an interplanetary optical relay at all:** Caltech's Space Solar Power Project, JAXA's power-beaming demonstrations, and ESA's Solaris initiative all beam power from **Earth orbit to the ground** — a range of hundreds of km (LEO) to about 36,000 km (GEO), not the tens of millions of km between planetary zones — and they use **microwave phased arrays**, not optical lasers, because coherent combining is far more mature at RF frequencies. That leg of Helios's own architecture (Earth-orbit-to-ground) is the one part of this concept that's close to what real, funded programs already do — see [`docs/tech-gaps/power-conversion.md`](./tech-gaps/power-conversion.md).

## Gap Status: what's real, extrapolated, and breakthrough-required

Rolled up from **six** technology-gap analyses in [`docs/tech-gaps/`](./tech-gaps/), reconciled into a single set of systems-integration decisions in [`docs/tech-gaps/synthesis.md`](./tech-gaps/synthesis.md). Two deep dives — [`control-systems.md`](./tech-gaps/control-systems.md) (real-time phase-locking control for the ~3,100-element array) and [`thermal-management.md`](./tech-gaps/thermal-management.md) (per-element waste-heat rejection) — were completed after the original four-document synthesis and surfaced two real conflicts that are now resolved rather than left open:

- **The radiator/packing conflict:** each of the array's ~3,100 elements must reject 600-1,200 kW of waste heat (a bigger heat source, per element, than the laser light it emits), which requires a radiator 44-190x larger than the ~63 m² of space the array's own 20%-fill-factor sparse geometry allots each element. Checking the alternatives against real numbers (see `synthesis.md` Part B) rules out both "more, smaller elements" (the mismatch is invariant to element count, and fixing it that way would require ~435,000 elements — far past any coordination-scaling ceiling) and "fewer, larger elements" (at N~100, each element's own radiator would need to be 249-610 m across — comparable to the whole array — and its ambient thermal deformation alone re-enters disqualifying territory). **Decision: keep the ~3,100-element, ~4m, ~400kW design point, and deploy each element's radiator out-of-plane** (perpendicular to the array's 2D packing geometry, which only constrains the beam-transverse projection, not depth), mechanically decoupled from the phase-critical optical bench via a flexure isolation mount plus a secondary coarse correction stage. This resolves the conflict without changing the aperture, orbit, element count, or per-element power. The mass consequence is real and stated plainly: radiator mass alone scales to roughly 13,000-372,000 tonnes array-wide (~90-3,700 Starship-class launches), a cost this project had not priced before this pass — see `synthesis.md` Part C.
- **The coordination-scaling risk:** per-element phase-lock control physics does not get harder as element count grows, but decentralized swarm-coordination literature shows real scaling trouble past a few hundred agents — short of the array's ~3,100. The proposed fix is a hierarchical/clustered architecture (clusters of 50-100 elements, 30-60 clusters), which is a reasoned engineering answer, not yet a demonstrated one. This is the single largest unresolved risk in the architecture; the next concrete test is a Coherent Cluster Demonstrator (N=24-32, real lasing element, ≥1 hour continuous coherent hold) — see `control-systems.md` and `synthesis.md` Part E.

- **Real today:** the diffraction physics itself; real space-PV cell efficiency; real fiber-laser conversion efficiency; Brown's historical rectenna demonstrations; mature grid-tie inverters; Starship-class heavy lift; deployable mesh apertures to ~25m; two-spacecraft millimeter formation flying (Proba-3); nanometer inter-satellite ranging *measurement* (GRACE-FO); ground-based nanometer fringe-tracking (CHARA/VLTI); small-scale in-space manufacturing demos (DARPA NOM4D); Kalman-filtered fringe-tracking control architecture (VLTI/GRAVITY); cold-gas micropropulsion at µN·s precision; Hubble-class attitude pointing, which independently matches this array's own tilt-tolerance requirement; SILVIA (JAXA) as funded-track evidence the 3-tier control stack is already being engineered; real spacecraft radiator performance and specific-mass figures (100-300 W/m², 1.5-10 kg/m²); Parker Solar Probe's active solar-array cooling loop; MESSENGER-class passive sunshade survival at 0.3-0.47 AU.
- **Reasonable extrapolation (10-20yr horizon, no new physics):** scaling coherent beam combining from ~100 to ~3,100 elements; scaling formation-flying from 2-3 spacecraft to dozens (next milestone: N=24-32) and eventually thousands via hierarchical clustering; combining existing metrology + control components into one free-flying system; adapting JWST-class figure control to a larger passive receiver; scaling deployable-radiator and liquid-cooled diode thermal technology to 2,800-12,000 m² per element; mechanically decoupled radiator mounts extending JWST-class isolation practice to a free-flying laser element.
- **Genuine breakthrough required, no current public roadmap:** simultaneously combining thousands of high-power channels with real-time nanometer phase coherence; real-time active phase control across a ~500m non-rigid space structure; a closed control loop where both the actuated body and its reference are independent free-flying bodies (never closed at any N); decentralized/hierarchical coherent control at N in the thousands, past the demonstrated few-hundred-agent scaling ceiling — the single largest unresolved risk in the whole architecture; the recoil-force/power-ripple self-coupling unique to a free-flying power-relay laser element; rejecting 600-1,200 kW continuously from a structure that must simultaneously hold a 76 nm RMS phase budget, with no cited precedent combining continuous kW-plus heat rejection and nanometer coherent phasing at any scale; formation-flying control precision improving 4-5 orders of magnitude beyond Proba-3; solar-conjunction blackout and extreme point-ahead pointing precision that no flown system has attempted.

**Overall verdict (see `synthesis.md` for full reasoning):** keep developing this architecture. Nothing in the two new deep dives changes the aperture (500m), orbit (~0.4 AU collector, 1.077 AU typical hop), or conversion-chain figures already in this document's Loss Model — no `simulations/baseline-scenario.json` values change as a result of this pass. The radiator/packing conflict, while genuinely serious, resolves to a known engineering pattern (out-of-plane radiators) rather than a physics-level disqualifier. The coordination-scaling risk remains the architecture's single biggest open question and is explicitly not treated as resolved — it is bounded and testable (the Coherent Cluster Demonstrator), not diffuse, which is why it does not currently change the verdict to reconsider the architecture.

## Limitations

- The prototype is not a hardware design model.
- The simulator does not validate orbital mechanics, thermal systems, atmospheric propagation, beam-control systems, or grid interconnection in full detail (though the orbital-mechanics analysis behind the current hop distance is real — see `docs/tech-gaps/orbital-architecture.md`).
- Metrics are scenario values for demonstration and comparison, not deployment predictions.
- The current browser experience focuses on one guided route and a small number of interactive controls.
- The beam-divergence model uses the *typical* hop distance (1.077 AU) as a fixed simulator value; the real distance varies continuously (0.6-1.4 AU) over the collector's synodic cycle, and a real solar-conjunction blackout (analogous to Mars comms blackouts) is not modeled at all.
- Two of the nine loss stages (collection gap, thermal rejection) remain illustrative control-driven placeholders. Earth-orbit receiver pointing is also illustrative. The other six are now grounded in cited real figures.
- Real point-ahead pointing precision for a 500 m aperture would need to be roughly 5 orders of magnitude tighter than NASA's actual DSOC deep-space laser link achieves today — flagged as unresolved, not modeled.

## Future Technical Improvements

- Run the single full-power, full-thermal-load element test article proposed in `docs/tech-gaps/thermal-management.md` — now the single highest-priority open item across all six gap analyses, since it's the concrete test that would confirm or refute the radiator-decoupling mitigation in `synthesis.md` Part B.5
- Run the Coherent Cluster Demonstrator (N=24-32) proposed in `docs/tech-gaps/control-systems.md` — the first real data point on whether hierarchical clustering actually holds coordination at scale
- Model the continuous orbital-geometry variation (0.6-1.4 AU swing, solar-conjunction blackout) as a time-varying scenario rather than a single fixed "typical" value
- Scenario loading and side-by-side comparison in the live demo
- Sensitivity analysis for loss stages and received-power outcomes
- Optimization experiments across relay-chain parameters
- Research review hooks for documented model validation boundaries
