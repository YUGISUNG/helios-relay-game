> Historical research note, retained for provenance. Its numerical claims and citations have not been independently validated. The current release uses the explicit assumptions in [simulation-assumptions.md](../simulation-assumptions.md). The claimed universal advantage of a single hop is overgeneralized; see [the audit correction](../repository-audit.md).

# Physical Realization of a 300-500m Coherent Optical Relay Structure

*Framing:* Imagine Gerard K. O'Neill's 1970s habit — take a wildly large space structure seriously enough to run the actual mass budget, the actual launch manifest, the actual thermal balance, and let the arithmetic tell you what's real — pointed at a modern in-space-assembly engineer's toolbox instead of a 1970s one. O'Neill's Stanford/NASA summer studies didn't ask "could humans live in space" as a slogan; they asked how many tons of lunar regolith a mass driver would need to throw per day to build a specific habitat by a specific date. That's the standard applied below to the coherent laser relay aperture: not "is 300-500m possible," but what launches it, what precedent exists for assembling it, what precision holds it coherent, and where the analysis runs out of real programs to point to.

## 1. Launch mass/volume budget

None of today's fairings can carry a 300-500m structure in one piece. The relevant numbers:

| Vehicle | Fairing diameter | Payload to LEO | Notes |
| --- | --- | --- | --- |
| Falcon Heavy | 5.2 m | 63.8 t expended / ~57 t booster-recovered / <50 t full reuse | GTO 26.7 t, Mars 16.8 t |
| SLS Block 1 (cargo) | 5.0 m | ~26-27 t payload in fairing | Block 1B adds an 8.4 m fairing option for co-manifested payloads |
| Starship (v3, 2026) | 9.0 m, ~18 m tall bay, ~1,000 m³ usable volume | ~100-150 t reusable, theoretically 200 t+ expended | Currently the largest flying-class vehicle; still in flight test as of mid-2026 |

Even Starship's 9 m fairing is roughly 1/35th to 1/55th the linear scale of a 300-500m structure. **Any realization strategy is necessarily modular** — either a sparse array of independently-launched free-flying elements, or a deployable structure that folds to fairing scale and self-expands (JWST-style), or both.

### Working the element-count math

The coherent-optics team hasn't fixed an element count or per-element mass yet, so this section works three bins across their stated 10s-100s-1000s range, using an assumed 200-500 kg per element (structure, phasing/pointing hardware, local power, thermal control) as an explicit placeholder — the single largest unverified number in this analysis, and the one that most needs the optics team's input to firm up.

| Element count (N) | Per-element mass (assumed) | Total dry mass | With 2-3x margin (structure, prop, support truss) | Launches needed |
| --- | --- | --- | --- | --- |
| ~20 ("10s") | 200-500 kg | 4-10 t | 8-30 t | 1 Falcon Heavy or 1 Starship — mass and stowed volume (~20 m³ if each folds to ~1 m³) are both trivial |
| ~150 ("100s") | 200-500 kg | 30-75 t | 60-225 t | 1-2 Starship-class flights (100-150 t reusable capacity); volume (~150 m³) still comfortably inside Starship's ~1,000 m³ bay |
| ~1,000 ("1000s") | 50-150 kg (elements likely shrink as count grows) | 50-150 t | 100-450 t | 2-5+ Starship-class flights on mass alone — but the harder constraint stops being mass and becomes fleet coherence (see Section 3) |

Two things matter more than raw mass as N grows:

- **Stowed volume, not launch mass, becomes the binding constraint** once individual elements carry any rigid aperture. A rigid 1-3 m mirror doesn't fold like a membrane; deployable-mesh heritage (Section 2) shows ~12-25:1 fold ratios are achievable, which is what makes packing dozens-to-hundreds of meter-class apertures into one fairing plausible at all.
- **Fleet-operations precedent, not launch vehicles, is the actual ceiling at N~1,000.** Starlink demonstrates that flying thousands of small satellites in a shared orbital regime is an operationally solved problem — but Starlink satellites are not coherently phased to each other; they hold independent, km-scale-separated stations. No mission has ever coherently phased more than two free-flying spacecraft (Section 3). The jump from "launch 1,000 satellites" (solved, Starlink) to "coherently phase 1,000 satellites" (unprecedented) is the real gap at the high end of the range, not the rocket.

## 2. Real precedent for in-space assembly and deployment

**ISS** — assembled from roughly 40+ launches (37 Space Shuttle flights plus Russian Proton/Soyuz launches) between Zarya's launch in November 1998 and substantial completion in 2011, over about 13 years, in LEO with continuous crew presence and real-time ground control. This is the only precedent for a large multi-launch orbital assembly campaign, and it depended on exactly the two things a 0.3-0.8 AU structure won't have: nearby crew and short comms lag.

**JWST** — not multi-vehicle assembly, but the best precedent for self-deploying folded optical structure. The sunshield alone required about 150 mechanism assemblies (roughly 140 release actuators, ~70 hinge assemblies, 8 deployment motors, ~400 pulleys, ~90 cables) folded into an Ariane 5-class fairing and self-deployed after launch — one spacecraft, zero human intervention, a genuinely hard single-shot deployment that worked. JWST's primary mirror itself is only 6.5 m — the largest optical aperture ever flown, and still two orders of magnitude short of 300-500m.

**Deployable mesh reflectors (AstroMesh and similar)** — real flight heritage from 3 m up to just over 12 m diameter (TDRS: 4.8 m; Inmarsat-4: three 9 m AstroMesh reflectors; MBSat: 12 m; at least one AstroMesh unit exceeding 12 m at only 55 kg). This is the closest existing precedent for a "fold small, deploy large" aperture element, and the natural building block for a sparse array — but heritage tops out around 25 m per element, an order of magnitude below anything approaching 300-500m as a single piece.

**DARPA NOM4D (Novel Orbital and Moon Manufacturing, Materials, and Mass-efficient Design)** — launched March 2022, eight industry/university teams, explicitly targeting the problem of building structures larger than any fairing by manufacturing/assembling raw material in orbit rather than launching finished structure. As of the most recent information found, the program has pivoted its Phase 3 from lab work to small-scale orbital demonstrations: Caltech (partnered with Momentus) planned an autonomous robotic construction demo in LEO for February 2026, launching on a Falcon 9 Transporter-16 rideshare via a Momentus Vigoride vehicle. This is real and in-progress, but it is a small-scale, LEO-only, first-generation demonstration — not evidence of large-structure manufacturing capability yet.

**Solar sails** — IKAROS (2010, JAXA) deployed a 196 m² membrane; LightSail 2 (2019, Planetary Society) deployed 32 m². Both are real flown precedent for large-membrane deployment, but two to three orders of magnitude below the area a 300-500m single membrane would represent (a 400m-diameter circular membrane is ~125,600 m², roughly 640x IKAROS or ~3,900x LightSail 2).

**Sparse-aperture formation-flying concepts** — NASA's Stellar Imager (SI) concept (never flown, design study only) called for 20-30 "mirrorsats" flying in formation across a virtual aperture ~0.5 km wide near Sun-Earth L2, directing light to a beam combiner 5 km away. This is the closest conceptual precedent to what the Helios optics team is describing — a sparse array of independently-flying elements rather than one rigid structure — but it is a paper study, not hardware, and its precision requirements were never demonstrated in flight.

## 3. Formation-flying precision: measurement vs. control (the key distinction)

This is the section where the honest answer is uncomfortable, and where GRACE-FO is frequently over-read.

**GRACE-FO's Laser Ranging Interferometer** genuinely measures the ~220 km inter-satellite distance to about 10 nanometers precision — repeatedly verified in flight since first light in 2018. But this is a **measurement**, not a control result: the two GRACE-FO satellites are not held at a fixed relative position: they drift through their natural orbital dynamics (with only coarse orbit maintenance), and the laser interferometer simply measures the changing distance with extraordinary precision. Nanometer-precision ranging does not imply nanometer-precision position *control*.

**Proba-3 (ESA, launched December 2024)** is the actual control precedent, and it's the best ever flown: two spacecraft held to millimeter and sub-millimeter relative position accuracy for several hours, at separations from 25 m to 250 m (demonstrated at 150 m), using camera-based sensors, a laser sensor, and a shadow-position sensor. This is real, current (achieved 2025), and impressive — and it is still roughly **five to six orders of magnitude coarser** than the sub-wavelength (tens-of-nanometers-scale, for near-IR light) relative-position stability that coherent optical phasing requires.

**LISA / LISA Pathfinder** adds a third data point that's also frequently over-read: LISA's drag-free control isolates a free-floating test *mass* inside each spacecraft from spacecraft-body jitter, and the laser interferometer measures that test mass's relative path length to picometer precision over million-km arms. That picometer figure describes an internal metrology measurement enabled by isolating a small proof mass from the spacecraft — not evidence that two whole spacecraft can be held rigidly at picometer relative position. The spacecraft themselves still move; only the isolated test-mass path length is measured (and actively nulled) that precisely.

**The honest gap**: the best demonstrated raw mechanical (thruster-based) control precision anywhere is Proba-3's millimeter level. The requirement for optical-wavelength coherence is on the order of tens of nanometers (a fraction of a wavelength — e.g., λ/20 for 1064-1550 nm light is roughly 50-80 nm). That's a control-precision gap of order 10⁴-10⁵, not something propulsion alone closes.

**How ground-based optical interferometry actually solves this problem** (and the real precedent for how a space version might): CHARA and the VLTI don't try to hold telescopes at nanometer *absolute* position either. They use a three-tier architecture:
1. Coarse mechanical positioning (rail-mounted optical delay line carts, meter-scale travel)
2. Continuous laser metrology sensing the actual residual optical path length
3. Fast piezo-actuated correction: CHARA's upgraded delay lines achieve ~12 nm residual tracking error with piezo stages capable of 0.2 nm closed-loop resolution, correcting at 100-130 Hz bandwidth; VLTI's fringe tracker uses a Kalman-filtered controller for the same purpose.

This is a real, flight-analogous (well, ground-analogous) precedent for closing the last five orders of magnitude — but it has only ever been done with delay lines mounted on rails in a fixed observatory, correcting for atmospheric and vibrational path-length noise on the order of microns. It has never been done between two independent, thruster-propelled, free-flying spacecraft with no physical rail connecting them. Building that combined stack (Proba-3-class coarse control + GRACE-FO/LISA-class inter-element laser metrology + CHARA/VLTI-class fast piezo correction, all in one flight system, all without a rail) is the specific, non-trivial engineering problem a sparse coherent array actually has to solve. No one has flown it.

## 4. Thermal and structural environment at 0.3-0.8 AU

Using the IAU-adopted solar constant of 1361 W/m² at 1 AU and the inverse-square law:

| Distance | Flux (W/m²) | Relative to Earth (1x) |
| --- | --- | ---: |
| 0.8 AU | 1361 / 0.8² = 2,127 | 1.56x |
| 0.5 AU | 1361 / 0.5² = 5,444 | 4.0x |
| 0.3 AU | 1361 / 0.3² = 15,122 | 11.1x |

Sanity check against real flight data: Parker Solar Probe experiences roughly 475x Earth's solar intensity at its closest approach (~9.86 solar radii, ~0.046 AU). Inverse-square predicts 1/0.046² ≈ 473x — matches, confirming the simple 1/r² model is sound at these distances (no exotic corrections needed for this order-of-magnitude analysis).

**Surviving the flux is a solved problem** — MESSENGER orbited Mercury at 0.31-0.47 AU using a ceramic-fabric sunshade (reaching ~350-370°C on the sun-facing side) to keep the spacecraft bus at ordinary electronics-friendly temperatures, with solar panels tilted to manage direct exposure. This is real, flown precedent directly in the 0.3-0.8 AU band the orbital-architecture team is considering.

**The harder problem is differential thermal expansion against the phasing budget**, and here scale matters enormously. Using a representative low-CTE composite (CFRP can be engineered to ~0.1-1 × 10⁻⁶/K, even slightly negative in the fiber direction; take a conservative 1 × 10⁻⁶/K) and a modest 50 K differential (sun-side vs. shade-side gradient, or a transient from an attitude slew):

```
ΔL = CTE × L × ΔT
```

- **A 400 m monolithic rigid structure:** ΔL = 1×10⁻⁶ × 400 m × 50 K = **0.02 m (20 mm)** — many orders of magnitude larger than any optical phasing tolerance. Using aluminum (CTE ≈ 23×10⁻⁶/K) instead: ΔL = 23×10⁻⁶ × 500 × 50 = **0.575 m** — obviously disqualifying, which is exactly why CFRP/composite/Invar-class materials are mandatory for any phase-critical structure at this scale (matching why JWST, gravitational-wave telescope designs, and Invar-class metrology structures all specify these materials).
- **A single 2 m sparse-array element** under the same 50 K swing: ΔL = 1×10⁻⁶ × 2 m × 50 K = **100 µm** — still four orders of magnitude bigger than the nm-scale phasing requirement, but now a locally correctable quantity via the same class of piezo delay-line actuator CHARA already flies (0.2 nm resolution, meters of range needed only in the rails, microns here).

This is the strongest quantitative argument in this document for a **sparse array over a monolithic structure**: thermal deformation scales with absolute length, so a formation of small, individually-thermally-controlled elements each carrying its own local active-correction stage is a fundamentally more tractable thermal problem than one continuous 400m truss trying to hold sub-wavelength figure across its entire span.

## Recommendation

**Do not pursue a monolithic 300-500m rigid or single-membrane deployable structure.** No engineering precedent supports building or holding coherent figure across a single piece at that scale — it would need to be roughly 15-70x the linear dimension of the largest flown deployable aperture (AstroMesh, ~25 m) or the largest flown deployable membrane assembly (JWST sunshield, ~21 m × 14 m), all while meeting a thermal-stability budget that Section 4 shows becomes centimeters-to-meters of uncorrected deformation at that scale even with good materials.

**Pursue a sparse array of dozens of moderate-aperture free-flying elements instead**, built by directly extending four technology lines that are each independently real today:

1. **Deployable mesh/panel apertures** (AstroMesh heritage, 3-25 m flown) sized each element at roughly 3-8 m — well within existing fold-ratio heritage, and small enough that Section 4's thermal-deformation arithmetic keeps each element's uncorrected drift in the correctable micron range rather than the uncorrectable centimeter range.
2. **Formation-flying station-keeping** extending Proba-3's millimeter-class two-spacecraft control to a modest N (start at N=3-5, scale toward the 10s-of-elements range as the concept matures) — a scaling extrapolation of demonstrated 2025 hardware, not a new physics problem, though genuinely unproven above N=2.
3. **Inter-element laser metrology** extending GRACE-FO/LISA-heritage laser ranging to continuously measure (not yet control) relative optical path length between elements at nm-to-pm precision — hardware heritage exists, needs to be repackaged for shorter, denser inter-element baselines than GRACE-FO's 220 km or LISA's million-km arms.
4. **Fast piezo phase correction** extending CHARA/VLTI-heritage delay-line technology (0.2 nm resolution, 100+ Hz bandwidth, demonstrated ~12 nm residual error) from a fixed rail-mounted ground observatory onto each free-flying element, to close the final five-orders-of-magnitude gap between Proba-3's mechanical control precision and the wavelength-fraction precision optical coherence needs.

**Suggested phasing**, sized to actual flight precedent rather than aspiration:

- **Phase 1 (demo, LEO or cislunar):** N=2-3 elements, adding optical inter-element metrology and piezo fringe-tracking on top of Proba-3-class formation flying — the natural next step past both Proba-3 and NOM4D's current small-scale LEO demos, and the first-ever integration of the full 3-tier control stack described in Section 3.
- **Phase 2 (target orbit validation):** scale to N=10-20 at the orbital-architecture team's chosen 0.3-0.8 AU distance once Phase 1 validates the control stack and MESSENGER-class thermal design is adapted to the specific elements.
- **Phase 3 (scale-up, only if the optics team's aperture/power budget demands it):** grow toward N in the dozens-to-~100 range. Treat anything approaching N~1,000 as a distinct, substantially higher-risk architecture (Section 1's fleet-coherence problem) requiring its own dedicated R&D program, not a simple continuation of Phase 3.

Launch-wise, Phase 2/3-scale arrays (N up to ~150, per Section 1's table) fit within 1-2 Starship-class flights on both mass and stowed-volume grounds — the launch vehicle is not the pacing item; the control-stack integration and autonomous-assembly demonstration are.

## Gap honesty

| Bucket | Item |
| --- | --- |
| **Real (flying or demonstrated now)** | Starship-class heavy lift (9 m fairing, ~100-150 t reusable, 2026); deployable mesh apertures to ~25 m (AstroMesh, flown since early 2000s); two-spacecraft mm-precision formation flying (Proba-3, 2025); nm-precision inter-satellite laser ranging *measurement* (GRACE-FO, since 2018); 0.3-0.47 AU thermal survival via sunshade (MESSENGER); ground-based nm-scale fringe tracking via piezo delay lines (CHARA/VLTI); first small-scale autonomous in-space manufacturing demos (DARPA NOM4D, Caltech/Momentus, planned Feb 2026, LEO only) |
| **Extrapolated (needs real R&D on top of existing precedent, plausible in 10-20 yr)** | Scaling formation flying from N=2 to N=dozens while holding mm-class control; integrating the coarse-control + laser-metrology + piezo-correction stack into one free-flying (non-rail) flight system — components are each real, never combined this way, never flown; autonomous assembly/rendezvous operations beyond LEO and beyond NOM4D's current small scale; adapting MESSENGER-class thermal design to individual sparse-array elements rather than one spacecraft bus |
| **Breakthrough-required (no clear current path)** | Any monolithic rigid or single-membrane structure at the full 300-500m scale — 15-70x beyond any flown deployable, with a thermal-deformation budget (Section 4) that swamps optical tolerance by orders of magnitude at that size; raw mechanical (thruster) relative-position control at nm-to-sub-µm precision between independent free-flying spacecraft — the best ever demonstrated is Proba-3's mm-level, a 10⁴-10⁵x gap that the "coarse control + active correction" architecture addresses in principle but has never closed in an actual free-flying (non-rail) system; sustained uncrewed autonomous assembly at 0.3-0.8 AU, where light lag alone (≈2.5 min one-way at 0.3 AU, ≈6.7 min one-way at 0.8 AU — computed from 1 AU = 1.496×10⁸ km and c = 299,792.458 km/s) rules out ISS-style real-time ground/crew intervention; coherent phasing at N~1,000-element scale, which is not a scaled-up version of the N~100 problem but likely a different, decentralized control-architecture regime with zero flight precedent (Starlink's thousands-of-satellites operations experience does not transfer, because those satellites are not phase-coherent with each other) |

## What still needs research

- **Firm element count, aperture size, and mass budget from the coherent-optics team.** This document's Section 1 launch math used a placeholder 50-500 kg/element range specifically because that number isn't set yet; it is the single biggest lever on every downstream conclusion (launch count, formation-flying N, per-element thermal budget).
- **A dedicated technology-demonstration mission for the combined metrology + fast-correction stack** (Section 3) between free-flying, non-rail-connected spacecraft — this has never been flown in any form and is the actual pacing item for the whole architecture, more than launch capacity or deployable-aperture size.
- **Solar radiation pressure on large deployable elements as a station-keeping propellant driver.** At 11x Earth's flux (0.3 AU), radiation pressure on a several-meter deployable aperture is not negligible and was not analyzed in this document — it directly affects station-keeping propellant/lifetime budgets and needs its own study.
- **Radiation and long-duration degradation environment for phasing electronics and optics at 0.3-0.8 AU** over a multi-year mission lifetime — not covered here, needs a dedicated study coordinated with whichever orbit the architecture team finalizes.
- **Autonomous assembly/rendezvous operations validated beyond LEO.** DARPA NOM4D's current demonstrations are LEO-only and small-scale; there is no flown precedent for autonomous (non-real-time-teleoperated) assembly at 0.3-0.8 AU, where light lag rules out the ISS's real-time-intervention model.
- **Whether N~1,000-scale arrays are architecturally necessary at all**, or whether the optics team's aperture/power target can be met in the dozens-to-~100 range where nearer-term precedent (Section 2-3) actually exists — this is as much a systems-engineering trade for the optics team as a structures question, and should be resolved before committing to either extreme.

---

*Sources consulted (via web search, current as of July 2026): SpaceX Starship v3 specifications (SatNews, Orbital Radar, NextSpaceflight); Falcon Heavy specifications (Wikipedia, SpaceX Payload User's Guide); SLS Block 1/1B fact sheets (NASA); JWST sunshield deployment mechanism counts (Spaceflight Now, NASA Science, ESA); DARPA NOM4D program status (DARPA.mil, SpaceNews, ExecutiveGov); ISS assembly history (ESA, ISS National Lab, Wikipedia); AstroMesh/TDRS deployable reflector specifications (ResearchGate, Caltech); Proba-3 formation-flying results (ESA, Phys.org, ResearchGate); GRACE-FO Laser Ranging Interferometer performance (Physical Review Letters, AEI/Max Planck, GFZ); LISA/LISA Pathfinder drag-free control (arXiv, eoPortal); JWST wavefront/segment-phasing tolerances (STScI, JWST User Documentation); IKAROS and LightSail 2 sail area (JAXA, Planetary Society); Stellar Imager sparse-aperture concept (NASA NTRS); Parker Solar Probe thermal environment (NASA, JHUAPL); MESSENGER sunshade thermal design (JHUAPL, TFAWS); IAU solar constant adoption (SORCE/TIM literature); CFRP/Invar coefficient-of-thermal-expansion data (ScienceDirect, CompositesWorld); CHARA/VLTI fringe-tracking and delay-line precision (A&A/GRAVITY fringe tracker papers, ESO VLTI documentation, arXiv CHARA delay line paper).*
