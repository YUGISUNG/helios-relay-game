# Synthesis: Candidate Single-Hop Architecture

**Status:** Integration pass over four independent technical analyses (`orbital-architecture.md`, `coherent-optics.md`, `space-structures.md`, `power-conversion.md`). This document resolves the one real conflict between them and defines the single candidate architecture now implemented in `simulations/baseline-scenario.json` and `game.js`.

---

## The integration catch

The coherent-optics analysis sized its recommended 450m/2,500-element array against a **0.5 AU placeholder distance**, given as a stand-in while the orbital-architecture analysis was still in progress. The orbital-architecture analysis, once complete, found the real typical single-hop distance (Mercury-zone collector to Earth orbit) is **1.077 AU** — more than double the placeholder — because the geometry of two circular orbits means typical separation is dominated by time spent away from closest approach, not by the best-case number.

Re-checked against the real distance using the optics team's own formula: a 450m aperture at 1.077 AU yields ~23% retained fraction (worst-case 1.4 AU: ~14%) — both still clear the >10% "meaningful" bar the optics team set, but with much less margin than the ~100% figure computed against the too-short placeholder. The orbital-architecture team's own recommendation of **≥500m**, computed directly against the real distance range, is the correct sizing and is what this synthesis adopts (35.7% typical / 21.1% worst-case retained fraction).

**Lesson for future gap analyses:** when teams work in parallel against a shared unresolved parameter, flag the placeholder loudly and re-check against the final value before adopting any team's headline number. This is exactly the kind of silent-drift risk the project's own "unify the config" Phase 1 work was meant to prevent, just one level up — between documents instead of between code and docs.

---

## Candidate architecture, as now implemented

**Route:** Sun → Mercury Zone (collector, ~0.4 AU) → Earth Orbit (single direct hop, no intermediate Venus relay) → Ground Rectenna.

**Why the Venus relay is removed:** the orbital-architecture analysis proved two compounding diffraction losses are always worse than one, for any aperture, at any split of a fixed total distance. Removing the intermediate hop is a strict improvement, not a simplification for its own sake.

**Why the collector stays near Mercury rather than moving outward:** the orbital-architecture analysis found that moving the collector toward Earth's orbit *increases* the typical relay distance (near-degenerate orbits spend most of their synodic cycle far apart, even though their best-case approach is closer), while also losing solar flux. Staying at ~0.4 AU wins on both counts.

**Beam-divergence hop:**
- Wavelength: 1064 nm (near-IR ytterbium-fiber fundamental; a shorter wavelength buys only a √λ aperture reduction while phase-lock tolerance degrades linearly with λ — not a good trade at this margin, per the optics analysis).
- Distance: 0.6 AU (min) / 1.077 AU (typical) / 1.4 AU (max), varying continuously over a ~124-day synodic cycle — not a fixed number, though the simulator still uses the typical value as its single working figure (see limitations below).
- Aperture: 500 m, synthesized from a sparse phased array (not a monolithic mirror — nothing close to 500m has ever been built as one piece).
- Retained fraction: ~35.7% at typical geometry, ~21.1% at worst-case (non-blackout) geometry.

**Array realization:** ~3,100 coherently-phased elements (~4m each, ~20% fill factor) per the optics team's design, scaled up from their 450m sizing to 500m. Physically built as a sparse formation-flying array (space-structures team), not a rigid structure — thermal deformation math shows a monolithic 400-500m structure would see centimeters of uncorrected thermal drift, while individual small elements stay in the correctable-micron range.

**Conversion chain, grounded in real cited figures (power-conversion team):**
- Solar-to-electric (PV): ~32% retained (68% loss) — real space-qualified triple-junction cell figure, not previously modeled at all.
- Electrical-to-laser: ~32% retained (68% loss) — real high-beam-quality fiber/diode-array figure; this and the PV step were previously combined into one unrealistically efficient 91%-retained placeholder.
- Earth-orbit receiver pointing: unchanged mechanic (still control-driven), renamed to reflect there's no intermediate relay anymore.
- Microwave conversion (DC-to-RF, transmit side): 65-80% retained — real magnetron/klystron figures, down from an illustrative 91-96%.
- Rectenna: 85-90% retained — Brown's own historical Goldstone/JPL-Raytheon figures and the modern McSpadden lab record.
- Grid handoff: 94-98% retained — mature grid-tie inverter figures, close to what was already modeled.

---

## What this changes about the headline numbers

The old two-hop model delivered ~77 microwatts out of 1,800 MW captured (~4×10⁻¹²% efficiency) — a result so small it wasn't a tuning problem, it was a "this architecture doesn't work" finding. The new single-hop, 500m-aperture, fully-grounded-conversion-chain model delivers a **meaningfully non-zero fraction** — see the updated `simulations/baseline-scenario.json` for the exact computed value. This is the difference between "the concept is dead" and "the concept requires a specific, named, hard set of technology advances" — which is the whole point of doing this analysis rather than stopping at the first bad number.

---

## What's real vs. extrapolated vs. breakthrough-required (rolled up across all four analyses)

**Real today:** the diffraction physics itself; real-space PV cell efficiency (~32%); real fiber-laser conversion efficiency; Brown's real historical rectenna demonstrations (82-90%); mature grid-tie inverter technology (95-98%); Starship-class heavy lift; deployable mesh apertures to ~25m (AstroMesh); two-spacecraft millimeter formation flying (Proba-3, 2025); nanometer-precision inter-satellite ranging *measurement* (GRACE-FO); ground-based nanometer fringe-tracking (CHARA/VLTI); small-scale in-space manufacturing demos (DARPA NOM4D, Feb 2026).

**Reasonable extrapolation (10-20 year horizon, no new physics required):** scaling coherent beam combining from ~100 demonstrated elements to ~3,100; scaling formation-flying from 2 spacecraft to dozens; combining existing metrology + control components into one free-flying (non-rail) system; adapting JWST-class figure control to a much larger passive receiver.

**Genuine breakthrough required, no current public roadmap:** simultaneously combining thousands of high-power (hundreds-of-kW) channels while maintaining real-time nanometer phase coherence (best demonstrated true coherent combining is ~10 kW; this needs GW-class); real-time (not quasi-static) active phase control across a ~500m non-rigid space structure; raw formation-flying control precision improving by 4-5 orders of magnitude beyond Proba-3's millimeter-class result; solar-conjunction blackout and extreme point-ahead pointing (~1/500,000 of beam divergence) that no flown system has attempted.

**The one genuinely good-news finding:** the *final* Earth-orbit-to-ground microwave leg (unaffected by any of the above — it was already a separate, shorter link) is real, funded, and flying today in early form (Caltech MAPLE, JAXA, ESA Solaris). That part of Helios's original concept was right from the start.

---

## What still needs research (highest priority across all four documents)

1. Lock down the interplanetary hop distance against a real orbital-mechanics/mission-design study (not the coplanar-circular-orbit approximation used here) before finalizing aperture size.
2. A dedicated demonstration of the combined coarse-control + laser-metrology + fast-piezo-correction stack between free-flying, non-rail spacecraft — never attempted at any scale, and the single biggest pacing item in the whole architecture.
3. Solar-conjunction blackout duration and point-ahead pointing precision, both flagged as unresolved control-systems problems this analysis surfaced but did not solve.
4. Real (not extrapolated) demonstration of >1 kW-class true coherent beam combining, let alone the ~400 kW/element this design needs.
