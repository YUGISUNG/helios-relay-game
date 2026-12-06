> Historical research note, retained for provenance. Its numerical claims and citations have not been independently validated. The current release uses the explicit assumptions in [simulation-assumptions.md](../simulation-assumptions.md). The claimed universal advantage of a single hop is overgeneralized; see [the audit correction](../repository-audit.md).

# Single-Hop Collector Orbit: Trade Study and Orbital Mechanics Reality Check

**Status:** Phase 1 technical analysis. Feeds `docs/technical-concept.md` and the loss model in `simulations/*.json`.
**Scope:** Does moving the collector off a fixed Mercury-zone/Venus-zone two-hop chain into a single-hop architecture actually work, and at what collector orbit and aperture class?

---

## Persona framing

This analysis is written channeling Peter Glaser — the engineer who patented the Satellite Solar Power Station concept in 1968 (US Patent 3,781,647) — fused with a modern deep-space trajectory designer. Glaser's defining habit, visible throughout his SSPS work, was refusing to let an elegant power-collection idea skip the "how does this energy actually arrive at a customer's meter" step; he forced every architecture back through transmission, pointing, and ground-conversion reality before it was allowed to be called a system. That is exactly the discipline this document applies to the "move the collector to a closer orbit and cut a hop" proposal: verify the arithmetic, verify the orbital mechanics that the arithmetic depends on, and say plainly where the proposal is right, where it is wrong, and where nobody has ever built the hardware being assumed.

---

## 1. Verifying the starting point

The existing loss model (`simulations/baseline-scenario.json`, `docs/technical-concept.md`) computes, for a diffraction-limited circular aperture:

```
θ ≈ 1.22 λ / D            (Rayleigh divergence half-angle)
spot ≈ 2.44 λ L / D        (spot diameter at range L)
fraction ≈ min(1, (D² / (2.44 λ L))²)     (D_t = D_r = D)
```

Checked against the project's own numbers: at L = 0.4 AU = 5.984×10¹⁰ m, D = 10 m, λ = 1064 nm, the denominator 2.44λL = 2.596×10⁻⁶ × 5.984×10¹⁰ = 1.553×10⁵ m. D²/that = 100/1.553×10⁵ = 6.44×10⁻⁴. Squared: **4.14×10⁻⁷**, i.e. ~4×10⁻⁷ retained fraction — matches the figure already in the project docs. The formula and the headline number both check out.

The compounding-hops claim also checks out algebraically: if a fixed total distance is split into N equal hops with the same aperture, each hop's individual fraction improves as 1/(L/N)² = N²/L² (shorter hop, less spreading), but total delivered fraction is (that fraction)ᴺ. Since fraction < 1 always at these aperture/wavelength/distance combinations, raising a number less than 1 to a higher power N makes it smaller, not larger. Two hops is provably worse than one for any real aperture in this problem. **Verified: cutting the relay to a single hop is the right instinct.**

What was **not** yet verified is the specific claim that the collector should move to ~0.7 AU. Section 4 below shows this part of the informal proposal is not optimal — sections 2–3 build the evidence for that correction.

---

## 2. Solar flux at candidate collector orbits

Flux(r) = 1361 W/m² × (1 AU / r)². (1361 W/m² is the standard total-solar-irradiance figure at 1 AU, consistent with the value already used in the project's framing of this problem.)

| r (AU) | Flux (W/m²) | vs. Earth (1361 W/m²) |
|---|---:|---:|
| 0.39 (Mercury, current baseline) | 8,949 | 6.58× |
| 0.4 | 8,506 | 6.25× |
| 0.5 | 5,444 | 4.00× |
| 0.6 | 3,781 | 2.78× |
| 0.7 | 2,778 | 2.04× |
| 0.8 | 2,127 | 1.56× |
| 0.9 | 1,680 | 1.24× |
| 1.0 (Earth) | 1,361 | 1.00× |

These match the figures already cited informally (6.6× at Mercury, 2.04× at 0.7 AU) — arithmetic confirmed.

---

## 3. Real single-hop relay distance: this is where "closer to Earth" stops meaning what it sounds like

### 3.1 The geometry

For two circular, coplanar orbits at heliocentric radii r₁ (collector) and r₂ = 1 AU (Earth), separated by heliocentric phase angle θ, the law of cosines gives instantaneous separation:

```
L(θ) = √(r₁² + r₂² − 2 r₁ r₂ cos θ)
```

- **Minimum** (θ = 0°, conjunction): L_min = |r₂ − r₁| = 1 − r₁
- **Maximum** (θ = 180°, the collector on the opposite side of the Sun from Earth): L_max = r₂ + r₁ = 1 + r₁
- **"Typical" case**: at θ = 90° (quadrature), L = √(r₁² + 1)

This θ = 90° point isn't an arbitrary midpoint. For two circular orbits, the rate of change of θ is constant (dθ/dt = ω_collector − ω_earth = constant), which means θ sweeps **uniformly in time** over a full synodic cycle. Since L(θ) is monotonic in θ over [0°, 180°], the **time-median** separation over a full synodic cycle is exactly L(90°) = √(r₁² + 1). This is a genuinely useful result — not just a convenient midpoint — and it's what the "typical" column below reports.

This min/max range convention matches what the project's own baseline scenario already documents for the current fixed hops (Mercury–Venus ≈ 0.3–1.1 AU, Venus–Earth ≈ 0.28–1.72 AU — both reproduce correctly from this same formula with real Mercury/Venus/Earth semi-major axes, cross-checking the method).

### 3.2 Distance table for candidate single-hop collector orbits

| r₁ (AU) | L_min (AU) | L_typ (AU) | L_max (AU) | L_min (Mkm) | L_typ (Mkm) | L_max (Mkm) |
|---|---:|---:|---:|---:|---:|---:|
| 0.4 | 0.600 | 1.077 | 1.400 | 89.8 | 161.1 | 209.5 |
| 0.5 | 0.500 | 1.118 | 1.500 | 74.8 | 167.3 | 224.4 |
| 0.6 | 0.400 | 1.166 | 1.600 | 59.8 | 174.5 | 239.4 |
| 0.7 | 0.300 | 1.221 | 1.700 | 44.9 | 182.7 | 254.3 |
| 0.8 | 0.200 | 1.281 | 1.800 | 29.9 | 191.6 | 269.3 |
| 0.9 | 0.100 | 1.345 | 1.900 | 15.0 | 201.3 | 284.2 |

(1 AU = 1.495978707×10¹¹ m, matching the `AU_METERS` constant already in `game.js`.)

**The counterintuitive finding:** moving the collector orbit closer to Earth's (r₁ → 1) does *not* shrink the typical relay distance — it grows it, from 1.077 AU at r₁=0.4 to 1.345 AU at r₁=0.9. The reason: as r₁ approaches 1 AU, the *minimum* distance shrinks toward zero (great, but brief — it only happens near exact conjunction), while the collector spends most of its synodic cycle on some other part of its orbit, and when r₁ ≈ r₂ that "somewhere else" is a *wide* swing (up to nearly 2 AU at opposition-like alignment). The best-case number gets better; the typical and worst-case numbers get worse. A proposal that reasons from "0.7 AU is closer to Earth's 1 AU than Mercury's 0.39 AU, so the relay hop should be shorter" is checking the wrong statistic.

---

## 4. Orbital periods, synodic periods, and what "the collector isn't locked to a planet" actually costs

### 4.1 Kepler's third law (T² ∝ r³, T in years, r in AU — standard, used as given)

| r₁ (AU) | Orbital period T | Synodic period vs. Earth (1/S = 1/T − 1/T_Earth) |
|---|---:|---:|
| 0.4 | 92.4 days (0.253 yr) | 123.7 days (0.339 yr) |
| 0.5 | 129.1 days (0.354 yr) | 199.8 days (0.547 yr) |
| 0.6 | 169.7 days (0.465 yr) | 317.1 days (0.868 yr) |
| 0.7 | 213.9 days (0.586 yr) | 516.3 days (1.414 yr) |
| 0.8 | 261.3 days (0.716 yr) | 918.2 days (2.514 yr) |
| 0.9 | 311.7 days (0.854 yr) | 2,133 days (5.841 yr) |

The synodic period is how long it takes the collector-Earth geometry to repeat. Note it *lengthens* sharply as r₁ approaches 1 AU — an orbit near-degenerate with Earth's takes years to cycle back through favorable geometry, while a Mercury-like orbit cycles every ~4 months.

### 4.2 What this means practically — no, it does not "just work" at a fixed zone

The current simulator models fixed hop distances (0.4 AU, 0.6 AU) as a static number. A real single-hop architecture with an independently-orbiting collector has **no fixed hop distance at all** — L(t) is a continuously varying quantity following the table in §3.2, cycling once per synodic period. Concretely, for the retained-fraction formula (fraction ∝ 1/L²), the delivered power at a fixed aperture varies over the synodic cycle by (L_max/L_min)²:

- r₁ = 0.4: (1.4/0.6)² ≈ **5.4×** swing between best and worst geometry
- r₁ = 0.9: (1.9/0.1)² ≈ **361×** swing (the L_min→0 limit is a brief, near-field spike; not to be read as sustained delivery)

This is a materially different kind of intermittency than solar power's day/night cycle — it's a multi-month-to-multi-year modulation envelope, fully predictable from ephemeris (this is deterministic celestial mechanics, not weather), but real, and not something a "fixed zone" model can represent.

**Solar-conjunction blackout — a hard outage, not just a distance penalty.** Near θ = 180° (L_max geometry), the Sun sits physically between collector and Earth. This is the same geometry that causes NASA's real, recurring **Mars solar conjunction blackouts**: communications with Mars are degraded or lost when the Sun-Mars-Earth angle drops below roughly 2–4°, producing a blackout of about **2 weeks every ~26 months** (Mars's synodic period is ~779.9 days) *(verified via search: JPL/NASA mission ops documentation)*. A single-hop Helios collector passing near θ = 180° would suffer the same effect — for some real angular window around exact alignment, no beam can get through at any aperture size, because the Sun's disk and corona are physically in the way. This means the "L_max" column in §3.2 isn't just "worse, but still working" — the geometry very close to it is a scheduled full outage, recurring every synodic period, whose duration depends on collector/beam alignment tolerance to solar proximity (not computed here — would need the actual angular exclusion zone for the specific optics, which nobody has designed yet).

**Beam-steering is a real, quantifiable, and much harder problem than "point a laser at a planet."** Using the collector and Earth's orbital velocities (v(r) = 2π/√r AU/yr, Kepler-derived; v_Earth = 6.283 AU/yr ≈ 29.78 km/s, standard figure) and computing the *apparent* angular rate of Earth as seen from the collector at the quadrature (typical) geometry — i.e. the transverse component of relative velocity divided by range — gives:

| r₁ (AU) | Apparent LOS angular rate at quadrature |
|---|---:|
| 0.4 | 0.0578 arcsec/s |
| 0.5 | 0.0561 arcsec/s |
| 0.6 | 0.0536 arcsec/s |
| 0.7 | 0.0506 arcsec/s |
| 0.8 | 0.0474 arcsec/s |
| 0.9 | 0.0442 arcsec/s |

(*My derivation for this document, built from standard orbital-velocity formulas — not a published figure, flagged as such.*) Two things follow from this, both important:

1. The rate barely changes across the candidate range (~23% slower at 0.9 AU than 0.4 AU) — moving the collector out does **not** meaningfully solve a tracking-rate problem, contrary to what intuition might suggest.
2. The absolute rate, ~0.05 arcsec/s, sounds slow — but compare it to the beam's own divergence angle. A 500 m aperture at 1064 nm has divergence half-angle θ = 1.22λ/D = 2.6×10⁻⁹ rad ≈ 0.00054 arcsec. Over one light-travel-time at ~1.1 AU (L/c ≈ 537 s, ~9 minutes), the apparent target position shifts by 0.058 arcsec/s × 537 s ≈ **31 arcsec** — a "point-ahead" angle roughly **58,000 times larger than the beam's own divergence angle**. NASA's DSOC (see §6) handles point-ahead at a comparable ~1 arcsec beam divergence (22 cm aperture), which is the same order of magnitude as the point-ahead offset itself — an easy, already-solved control problem at that aperture. Shrinking the aperture spot by 4 orders of magnitude (going from 22 cm to 500 m) while the point-ahead offset stays governed by orbital geometry (not aperture) turns this into a control problem nobody has demonstrated: predicting and holding a pointing direction to a precision roughly 1/500,000th of the angular offset being corrected for. **This is flagged as a derived, unverified-in-practice consequence of the physics — no flown system operates in this regime.**

### 4.3 Would a resonant or non-Keplerian orbit help?

- **Lagrange point L4/L5 (leading/trailing Earth by 60°):** geometrically fixed at exactly 1 AU from Earth forever (equilateral Sun-Earth-L4/L5 triangle, side = Earth-Sun distance) — zero orbital-phase drift, zero synodic modulation, no solar-conjunction blackout. But heliocentric distance is also ~1 AU, so flux = 1361 W/m², i.e. **1.0×, the same as Earth** — this discards the entire reason to put the collector closer to the Sun in the first place. Not useful for this application, but worth naming as the "geometry-only" extreme of the trade space.
- **Displaced non-Keplerian "statite" orbit:** Robert L. Forward proposed and patented (1989–1993) using continuous solar-sail radiation pressure to hold a spacecraft at a radius/period combination that ordinary two-body gravity would not allow — e.g., "hovering" sunward of a planet at a fixed offset rather than orbiting it *(verified via search: Forward's statite concept, Wikipedia/Centauri Dreams secondary sources; primary patent not independently re-verified here)*. In principle this could hold a collector at, say, 0.8 AU on the sunward side of Earth's orbit, synchronized to Earth's 1-year period, at a fixed ~0.2 AU separation, combining higher flux with a non-drifting relay geometry. In practice: Forward's statite concept was sized for lightweight sail-only spacecraft (comm relays, polar-sitting platforms), not a multi-hundred-meter transmitting collector array with heavy optics and structure. Whether continuous sail-thrust station-keeping scales to the mass of a power-collection-and-relay platform is **an open question this document cannot answer and has not attempted to size** — flagged for further research, not assumed.
- **A phased constellation instead of one collector:** spreading several collectors around the same orbit (evenly spaced in phase) would smooth the (L_max/L_min)² modulation into a steadier aggregate delivery, at the cost of building N collectors instead of one. This is a reasoned inference from the modulation math above, not something drawn from any cited program — flagged as an architecture idea worth modeling quantitatively in a later phase, not a validated conclusion.

---

## 5. Retained fraction across realistic geometry, by aperture class

Using fraction = min(1, (D²/(2.44λL))²), λ = 1064 nm, D_t = D_r = D, evaluated at each orbit's L_min / L_typ / L_max from §3.2. ("Sat." = formula saturates above 1.0, i.e. the uniform-illumination near-field approximation breaks down; read as "effectively near-total capture very briefly near exact conjunction," not a sustained number.)

### D = 10 m (current simulator baseline aperture)

| r₁ (AU) | Fraction @ L_min | Fraction @ L_typ | Fraction @ L_max |
|---|---:|---:|---:|
| 0.4 | 1.8×10⁻⁷ | 5.7×10⁻⁸ | 3.4×10⁻⁸ |
| 0.5 | 2.7×10⁻⁷ | 5.3×10⁻⁸ | 2.9×10⁻⁸ |
| 0.6 | 4.1×10⁻⁷ | 4.9×10⁻⁸ | 2.6×10⁻⁸ |
| 0.7 | 7.4×10⁻⁷ | 4.4×10⁻⁸ | 2.3×10⁻⁸ |
| 0.8 | 1.7×10⁻⁶ | 4.0×10⁻⁸ | 2.0×10⁻⁸ |
| 0.9 | 6.6×10⁻⁶ | 3.7×10⁻⁸ | 1.8×10⁻⁸ |

At 10 m, every single-hop option is as undeliverable as the current two-hop model — confirming the existing project finding extends past the specific 0.4/0.6 AU fixed-hop case: 10 m apertures don't close a single ~1 AU-class hop either.

### D = 100 m

| r₁ (AU) | Fraction @ L_min | Fraction @ L_typ | Fraction @ L_max |
|---|---:|---:|---:|
| 0.4 | 0.18% | 0.057% | 0.034% |
| 0.5 | 0.27% | 0.053% | 0.029% |
| 0.6 | 0.41% | 0.049% | 0.026% |
| 0.7 | 0.74% | 0.044% | 0.023% |
| 0.8 | 1.66% | 0.040% | 0.020% |
| 0.9 | 6.63% | 0.037% | 0.018% |

Still nowhere near a meaningful captured fraction under typical or worst-case geometry.

### D = 300 m

| r₁ (AU) | Fraction @ L_min | Fraction @ L_typ | Fraction @ L_max |
|---|---:|---:|---:|
| 0.4 | 14.9% | 4.6% | 2.7% |
| 0.5 | 21.5% | 4.3% | 2.4% |
| 0.6 | 33.6% | 3.9% | 2.1% |
| 0.7 | 59.7% | 3.6% | 1.9% |
| 0.8 | Sat. | 3.3% | 1.7% |
| 0.9 | Sat. | 3.0% | 1.5% |

Good near conjunction only — the typical/worst-case columns (the ones that matter for a system that has to work across a full synodic cycle, not just its best day) are still under 5%.

### D = 500 m

| r₁ (AU) | Fraction @ L_min | Fraction @ L_typ | Fraction @ L_max |
|---|---:|---:|---:|
| 0.4 | Sat. | **35.7%** | **21.1%** |
| 0.5 | Sat. | 33.2% | 18.4% |
| 0.6 | Sat. | 30.5% | 16.2% |
| 0.7 | Sat. | 27.8% | 14.3% |
| 0.8 | Sat. | 25.3% | 12.8% |
| 0.9 | Sat. | 22.9% | 11.5% |

This is the first aperture class where **every** candidate orbit clears a double-digit captured fraction even at its *worst realistic (non-blackout) geometry* — and 0.4 AU is the strongest performer on this metric across the board.

---

## 6. Reality check against actual flown optical hardware

- **JWST's 6.5 m segmented primary** is the largest optical aperture ever flown (already established in `docs/technical-concept.md`/`simulations/baseline-scenario.json`) — 10 m is already 1.5× that; 500 m is roughly **77×** JWST's diameter.
- **NASA's Deep Space Optical Communications (DSOC)**, flown on the Psyche mission, used a **22 cm** flight transmit aperture and downlinked to the **5.1 m (200-inch) Hale Telescope** at Palomar, demonstrating optical links out to **~494 million km (~3.3 AU)** at data rates up to several Mbps *(verified via search: JPL press materials)*. This is the actual state of the art for interplanetary optical apertures — sub-meter transmit, single-digit-meter receive. It is a communications system (photon-counting, bits), not a power-delivery system, and it sits 3–4 orders of magnitude below the 100s-of-meters apertures this analysis needs for a meaningful captured power fraction.
- **Coherent phased-array laser transmission** — what a 100–500 m "aperture" would actually have to be, since no monolithic mirror at that scale exists or is proposed — tops out today at handfuls of high-power beams (e.g., DARPA's Excalibur program combines on the order of 7 beams coherently) or centimeter-scale integrated photonic arrays (e.g., an 8,192-element on-chip optical phased array forms a near-centimeter aperture) *(verified via search)*. Fiber-array literature discusses scaling coherently-combined apertures to tens of meters in principle, but nothing at the 100–500 m scale this recommendation calls for has been built or, as far as this search found, seriously engineered.

---

## Recommendation

**Keep the collector near Mercury's orbit (~0.4 AU, consistent with the existing baseline), and route it in a single direct hop to Earth orbit — do not build the Venus-zone relay stage, and do not move the collector out to ~0.7 AU.**

Reasoning, pulling the sections above together:

1. The core informal proposal — cut the two-hop chain to one hop — is verified correct (§1). Compounding sub-unity fractions across more hops is strictly worse.
2. The specific "move outward to ~0.7 AU" part of the proposal is **not** supported once relay-distance is computed properly (§3): the *typical* single-hop distance actually **grows** as the collector orbit approaches Earth's (1.077 AU at 0.4 AU collector orbit vs. 1.345 AU at 0.9 AU), because near-degenerate orbits spend most of their synodic cycle far apart even though their best-case approach is very close. Combined with flux dropping by more than 3× from 0.4 to 0.9 AU, the composite "delivered-power index" (flux ratio × retained fraction at fixed aperture) favors 0.4 AU over 0.9 AU by roughly **8×** (§5, D = 500 m: 6.25 × 0.357 ≈ 2.23 vs. 1.235 × 0.229 ≈ 0.283).
3. The only real benefits of moving outward — a modest (~23%, not order-of-magnitude) reduction in beam-steering slew rate, and a less extreme thermal/flux environment for the transmitting optics — are real but secondary, and do not offset the flux and distance penalties on the primary delivered-power metric.
4. **Aperture class: ≥500 m**, coherently phased (not monolithic — no mirror close to that size exists or is proposed by any program found in this search). At 0.4 AU this delivers **~21% captured fraction at the worst realistic (non-blackout) geometry and ~36% at typical geometry** — comfortably inside a "meaningful" 10–50% target even without relying on the best-case (near-conjunction) numbers, which is the right way to size this, since a system that only works on its best day isn't a system. 300 m apertures fall short (≤5–15% outside of brief near-conjunction windows) and are not recommended as sufficient.
5. This single-hop, ~0.4 AU, ≥500 m architecture still requires solving beam-steering/point-ahead control (§4.2) and needs a real answer on solar-conjunction blackout duration (§4.2) before it can be called closed — neither is solved by aperture size or orbit choice alone.

---

## What still needs research

- **Coherent phased-array optical transmission at 100–500 m scale has no engineering precedent.** Current state of the art is centimeter-to-few-meter coherent combination (§6). Scaling this by 2+ orders of magnitude is not a scale-up of an existing design, it's an unsolved problem — flagged, not solved, here.
- **Point-ahead pointing precision at ~1/500,000 of the beam's own divergence angle** (§4.2) is a derived consequence of this analysis's own math, not something any flown system has attempted (DSOC's comparable ratio is closer to 1:1). Needs a control-systems study this document doesn't provide.
- **Solar-conjunction blackout duration and angular exclusion zone** for a Helios-scale optical beam near θ≈180° geometry is not computed here — only the analogous, verified Mars radio-conjunction figure (~2 weeks/~26 months) is cited as a real-world comparison. The actual duration depends on beam/optics tolerance to solar proximity, which hasn't been specified.
- **Displaced non-Keplerian ("statite") station-keeping at collector-array mass and size** is a real, patented concept (Forward) but has only been analyzed in the literature for light sail-only spacecraft, not multi-hundred-meter power-collection-and-relay platforms. Mass/thrust feasibility at this scale is unassessed.
- **Thermal and structural engineering at 0.4 AU flux (~8,500 W/m², 6.25× Earth)** for a several-hundred-meter optical structure is a real constraint this document doesn't size — it only computes flux, not what it does to a real transmitting array's optical figure, cooling system, or structural stability. This is the boundary the existing loss model's "thermal rejection" stage already flags as illustrative/unconnected to a real thermal design.
- **Constellation/multi-collector smoothing of the synodic delivery modulation** (§4.3) is a reasoned idea, not a validated one — needs its own quantitative model (number of collectors, phase spacing, aggregate delivery variance) before it belongs in the architecture, not just the discussion.
- **This entire analysis assumes coplanar, circular, unperturbed two-body orbits.** Real orbits have eccentricity and mutual inclination; a real mission would also contend with n-body perturbations, solar radiation pressure on a large lightweight structure, and station-keeping propellant budgets — none of which are modeled here. The min/max/typical distance ranges in §3 are a first-order geometric approximation, consistent with the approximation style already used elsewhere in this project's docs, not a mission-design-grade ephemeris analysis.
