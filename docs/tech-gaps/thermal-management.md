> Historical research note, retained for provenance. Its numerical claims and citations have not been independently validated. The current release uses the explicit assumptions in [simulation-assumptions.md](../simulation-assumptions.md). The claimed universal advantage of a single hop is overgeneralized; see [the audit correction](../repository-audit.md).

# Per-Element Thermal Management: Rejecting Waste Heat Without Breaking Phase Lock

*Framing: two engineering traditions, one problem. The first is Parker Solar Probe's thermal protection system team — the discipline that proved a spacecraft can sit inside a corona-adjacent environment at ~475x Earth's solar flux and keep a bus at room temperature behind 2,400°F of carbon-carbon shielding, entirely passively, with no moving parts and no internally generated heat load to speak of. The second is a modern DoD directed-energy laser thermal packaging engineer — the people who spend their careers moving hundreds of kilowatts of pump-diode waste heat off a gain medium fast enough that the laser doesn't detune itself, using liquid cooling loops, heat pipes, and deployable radiators sized by real W/m² numbers, not slide-deck round numbers. PSP answers "can you survive being cooked by the Sun." The DoD engineer answers "can you actively reject the heat your own machine makes while it's being cooked by the Sun." Helios's transmit array needs both answers at once, at a scale neither tradition has actually built, and this document is the arithmetic that shows exactly where the two traditions stop covering the problem and a real gap begins.*

---

## 1. Sizing the waste-heat problem

The fixed design point (from `coherent-optics.md` and `power-conversion.md`): each of ~3,100 elements outputs **~400 kW of laser light** at **25-40% electrical-to-laser wall-plug efficiency** (grounded range for a near-diffraction-limited, high-power fiber/diode-combined source; `power-conversion.md`'s own adopted midpoint for this stage is ~32%).

Efficiency is defined as optical-out / electrical-in, so:

```
electrical input required = optical output / efficiency
waste heat = electrical input − optical output = optical output × (1/efficiency − 1)
```

| Wall-plug efficiency | Electrical input required per element | Waste heat per element | Waste heat as % of electrical input |
|---:|---:|---:|---:|
| 25% (low end) | 1,600 kW | **1,200 kW** | 75% |
| 32% (project's own midpoint, `power-conversion.md`) | 1,250 kW | **850 kW** | 68% |
| 40% (high end) | 1,000 kW | **600 kW** | 60% |

**This is the number nothing in the project has sized until now.** Every element — a 4 m-class optical structure — has to continuously reject 600-1,200 kW of waste heat. That figure is *in addition to* the ~8,500-8,950 W/m² ambient solar flux the element's own structure absorbs from the Sun (the passive, MESSENGER-solved problem). Over the element's ~12.6 m² frontal area (π×2²), ambient solar absorption is on the order of ~100 kW if fully illuminated and completely unshaded — already smaller than the internally-generated waste heat at every efficiency point in the table above. **The laser itself is a bigger heat source than the Sun is, for this specific piece of hardware** — the inverse of the situation MESSENGER and Parker Solar Probe were built to solve.

### Array-wide total

Scaling by the full ~3,100-element array:

| Efficiency | Total electrical input, array-wide | Total waste heat, array-wide | Total optical output, array-wide |
|---:|---:|---:|---:|
| 25% | 4.96 GW | **3.72 GW** | ~1.24 GW |
| 32% | 3.875 GW | **2.635 GW** | ~1.24 GW |
| 40% | 3.1 GW | **1.86 GW** | ~1.24 GW |

The array must continuously reject **more waste heat (1.86-3.72 GW) than the ~1.24 GW of optical power it is trying to deliver** — comparable in raw magnitude to the thermal-rejection load of a large terrestrial nuclear power station's cooling system, except done entirely by radiation to space, from ~3,100 independent free-flying elements, none of which has access to a cooling tower, a river, or any heat sink other than infrared emission into a background environment already elevated by the 0.4 AU solar flux.

---

## 2. Sizing a real radiator, and the number it produces

### 2a. What real spacecraft radiators actually achieve (verified via search)

Real flown radiators reject heat at rates far below the ambient solar flux, because they're radiating via the Stefan-Boltzmann law at ordinary spacecraft operating temperatures (~270-320 K), not at solar-equivalent flux:

- **ISS External Active Thermal Control System**: rejects up to **70 kW** through a reported ~422-840 m² of ammonia-loop radiator panels across different secondary sources (panel modules are 3.33 m × 2.64 m each, eight per radiator assembly) — working out to roughly **83-166 W/m²** in practice. [Yendler, AIAA/USU Small Sat Conference 2020](https://digitalcommons.usu.edu/cgi/viewcontent.cgi?article=4643&context=smallsat), [Cooling for Orbital Compute, spacecomputer.io](https://blog.spacecomputer.io/cooling-for-orbital-compute/) — flagging explicitly that these two secondary sources disagree on total panel area by ~2x, so I'm treating 100-170 W/m² as the real-hardware range rather than a single point.
- **Idealized blackbody-class radiator** at 300 K, ε≈0.85-0.9: Stefan-Boltzmann gives ≈**330-460 W/m²** single-sided — this is the theoretical ceiling a well-designed panel approaches at ordinary spacecraft temperature, and it's roughly consistent with the oft-cited engineering rule of thumb "~350 W/m² at 300 K" used in spacecraft thermal design references. [Atomic Rockets/projectrho heat-radiator reference](https://www.projectrho.com/public_html/rocket/heatrad.php) (a secondary, enthusiast-engineering source — order-of-magnitude only, not a primary citation).
- Running the radiator hotter raises the rate steeply (∝T⁴): ≈**765-1,300 W/m²** at 350-400 K, ≈**2,100-3,200 W/m²** at 450-500 K (same ε≈0.9 assumption). This is real physics, not a projection, but it runs directly against the laser thermal requirement below.

### 2b. What real high-power laser cooling looks like (verified via search)

- Pump-diode substrate heat flux runs **300-600 W/cm²** at the chip level — an order of magnitude above what air cooling can handle (~10-30 W/cm²), which is why every high-power diode-pumped system uses liquid cooling, heat pipes, or thermoelectric assist at the module level. [ResearchGate, "Thermal management strategies for high power semiconductor pump lasers"](https://www.researchgate.net/publication/3425987_Thermal_management_stategies_for_high_power_semiconductor_pump_lasers)
- Vascularized liquid-metal cooling has been demonstrated removing **2,000 W** from a diode array while holding the heat-sink surface below 54°C — real, but this is a single module's local heat-spreading solution, not a radiator-to-space solution; it moves heat *to* a coolant loop, it doesn't reject it *from* the spacecraft. [ScienceDirect, vascularized liquid metal cooling](https://www.sciencedirect.com/science/article/abs/pii/S1359431119326560)
- DoD high-energy-laser thermal management (HELCAP ~300 kW-class, Songbow ~400 kW target) explicitly notes that laser efficiency and wavelength stability both degrade if diode temperature isn't tightly held, and that these systems lean on **duty-cycle relief** — short high-power bursts interspersed with long quiescent cooldown intervals — to keep the thermal system size manageable. [Mobility Engineering Technology, thermal management for DEW](https://www.mobilityengineeringtech.com/component/content/article/37608-thermal-management-for-directed-energy-weapons)
- **This duty-cycle relief does not exist for Helios.** A power relay has to run continuously (that's the entire point of space-based solar power vs. ground solar), so the 600-1,200 kW/element load computed in Section 1 must be rejected in steady state, all the time — a categorically harder thermal duty than the DoD precedent it most resembles.
- One partial, genuinely relevant precedent already exists at a similar solar distance: **Parker Solar Probe's solar-array cooling loop** actively pumps water through a titanium cold-plate to reject **6,000 W** of heat from its solar arrays to dedicated radiators mounted on the heat-shield structure — a real, flown, *active* thermal-rejection system operating at extreme solar flux. [JHUAPL, "Cool Power"](https://www.jhuapl.edu/news/news-releases/170621-cool-power), [eoPortal, PSP](https://www.eoportal.org/satellite-missions/psp) This is the closest single flown analog to "actively reject heat while parked near the Sun" — and it is **100-200x smaller** than what one Helios element needs (Section 4 returns to why this matters for the PSP comparison).

### 2c. Sizing the radiator: area and mass per element

Using the waste-heat range from Section 1 (600-1,200 kW/element, 850 kW at the project's own midpoint) against the real-hardware rejection-rate range from Section 2a (100-300 W/m², spanning ISS-actual to idealized 300 K blackbody — deliberately not using the 450-500 K "optimistic hot radiator" numbers as the headline case, because pushing diode/coolant-loop temperature that high runs against the laser-efficiency and lifetime constraints noted in 2b):

| Scenario | Waste heat | Rejection rate | **Radiator area required** |
|---|---:|---:|---:|
| Conservative (ISS-actual rate, high-eff laser) | 600 kW | 150 W/m² | **~4,000 m²** |
| Conservative (ISS-actual rate, low-eff laser) | 1,200 kW | 100 W/m² | **~12,000 m²** |
| Midpoint (project's 32% eff., idealized 300K blackbody) | 850 kW | 300 W/m² | **~2,800 m²** |
| Optimistic stretch (hot radiator, 400-450K, accepting efficiency/lifetime penalty) | 600-850 kW | 800-1,500 W/m² | **~400-1,050 m²** |

**Headline comparison:** the element's own optical aperture is a ~4 m circle — **12.6 m²**. Even the most optimistic radiator scenario above is **~30-85x** that footprint; the realistic range is **~220-950x**. A structure built to be small specifically so its thermal deformation stays in the "locally correctable" regime (space-structures.md's whole argument) turns out to need a radiator one to three orders of magnitude larger than the optic it's attached to.

**A second, previously unconsidered constraint — the radiator doesn't fit in the array's own geometry.** `coherent-optics.md` sized the sparse array at ~20% fill factor, 3,100 elements over a 500 m baseline: total array area ≈ π×250² ≈ 196,350 m², so the *average* area allotted to each element (its "cell" in the sparse packing) is only **196,350 / 3,100 ≈ 63 m²**. Compare that to the radiator area numbers above: even the optimistic scenario (~400-1,050 m²) is **6-17x** larger than an element's average allotted cell; the realistic range (2,800-12,000 m²) is **44-190x** larger. **If each element's radiator has to stay roughly in-plane with the array (to avoid clipping the outgoing beam or intercepting a neighbor's beam), radiators of adjacent elements cannot avoid overlapping or shadowing each other at the fill factor and spacing the optics team chose.** The likely mitigation — orient each radiator out of the array plane, facing away from both the Sun and the neighboring elements — is plausible but introduces its own new problems: it changes each element's mass distribution and radiation-pressure torque arm (feeding back into the station-keeping propellant budget `space-structures.md` flagged as unstudied), and it risks elements radiating waste heat *into* each other if the geometry isn't carefully deconflicted across ~3,100 independently-flying bodies. **This is a genuine finding this analysis surfaces that no prior document caught**, because it only appears once waste heat and radiator area are actually computed together with the array's packing geometry.

### 2d. Mass

Real specific-mass figures for spacecraft radiators, verified via search, span a wide range depending on maturity:

- Conventional, flown-heritage deployable panels: **~10 kg/m²** (current large radiator systems), with recent design targets aiming for **<8 kg/m²**.
- Advanced heat-pipe designs: carbon-carbon composite heat-pipe radiator prototype, **~1.45 kg/m²** (NASA/NTRS test article). [NASA NTRS 19980236936](https://ntrs.nasa.gov/archive/nasa/casi.ntrs.nasa.gov/19980236936.pdf)
- Lunar fission surface-power radiator concepts: **5.24-10.95 kg/m²**. [ResearchGate, lightweight heat pipe radiator panel](https://www.researchgate.net/publication/382637384_Lightweight_Heat_Pipe_Radiator_Panel_for_Lunar_Surface_Fission_Power_Systems)
- Rotating-film radiator (advanced concept, unflown): **3.5 kg/m²** (5.5 kg/kW). [ResearchGate, review of advanced radiator technologies](https://www.researchgate.net/publication/24301713_Review_of_advanced_radiator_technologies_for_spacecraft_power_systems_and_space_thermal_control)
- **Liquid droplet radiators** (LDR, an unflown, exotic concept): the droplet sheet itself can reach specific mass as low as **~0.1 kg/m²** even using dense liquid tin — one to two orders of magnitude lighter than any solid-panel radiator — but the paper generating this figure explicitly notes the droplet generator, collector, heat exchanger, and pump "may comprise most of the radiator system mass," so the 0.1 kg/m² figure is not a system-level number. [NASA TM 89852](https://ntrs.nasa.gov/api/citations/19870010920/downloads/19870010920.pdf), [Wikipedia, liquid droplet radiator](https://en.wikipedia.org/wiki/Liquid_droplet_radiator) **More importantly for Helios: a liquid droplet radiator is a literal spray of flying droplets — mechanically the opposite of a vibration-free, dimensionally stable precision optical platform.** It is very likely disqualified on phase-stability grounds alone, independent of its mass advantage, for any element that has to hold nanometer-scale figure. Flagging this as a judgment call, not a verified engineering conclusion — no source addressed LDR compatibility with adjacent coherent optics.

Using the credible conventional/advanced range (**1.5-10 kg/m²**) against the realistic area range (2,800-12,000 m²) from 2c:

**Radiator mass per element ≈ 4,200 kg to 120,000 kg (4.2-120 tonnes).**

`space-structures.md`'s entire launch-mass analysis assumed **200-500 kg per element** (structure, phasing/pointing hardware, local power, and thermal control *combined*) at low N, tapering to 50-150 kg/element as N approaches 1,000 — explicitly flagged there as "the single largest unverified number in this analysis." **The radiator alone, sized against real waste heat that hadn't been computed yet when that placeholder was chosen, is plausibly 10-400x that entire placeholder mass.** Scaled to the full array: 3,100 × (4,200-120,000 kg) ≈ **13,000-372,000 tonnes** of radiator mass alone — against Starship-class reusable payload of ~100-150 t/flight, that's roughly **90-3,700 launches** for radiators alone, dwarfing the "2-5+ Starship-class flights" `space-structures.md` estimated for the entire N~1,000 array before this document's numbers existed. **This is the single largest quantitative correction this document makes to the existing project mass/launch budget**, and it should be treated as provisional given how wide the specific-mass range is (a ~7x spread across cited sources) — but even at the low end, it is not a rounding error.

---

## 3. Does rejecting this heat threaten the 76 nm phase budget?

`space-structures.md` already worked the ambient-only case using `ΔL = CTE × L × ΔT` with a conservative CFRP CTE of 1×10⁻⁶/K and a 50 K gradient:

- 400 m monolithic structure: ΔL = 1×10⁻⁶ × 400 × 50 = **20 mm** — disqualifying, the reason the array is sparse rather than monolithic.
- 2 m single element: ΔL = 1×10⁻⁶ × 2 × 50 = **100 µm** — small enough to be "locally correctable" by a CHARA-class piezo delay-line stage.
- Extending that same logic to the design's actual ~4 m element: ΔL = 1×10⁻⁶ × 4 × 50 = **200 µm** — still in the same "locally correctable" regime the space-structures analysis relied on.

That 200 µm figure was computed against *passive ambient* solar/attitude gradients only. It says nothing about the gradient created by actively rejecting 600-1,200 kW from one side of the element while the laser gain medium sits on the other.

**Sizing the active case:** Section 2c's realistic radiator area (2,800-12,000 m² per element) implies a characteristic linear dimension, taking √area as a shape-agnostic proxy for the deployed panel's longest structural run: √2,800 ≈ **53 m**, √12,000 ≈ **110 m**. Even the optimistic scenario (~400-1,050 m²) gives √area ≈ 20-32 m. Applying the same CFRP CTE and the same 50 K sun-side/shade-side differential (root of the radiator, thermally coupled to the ~300-350 K coolant loop and diode housing, vs. tip, radiating toward cold deep space with a very different view factor):

| Structure | Characteristic length L | ΔL = CTE × L × ΔT (50K) |
|---|---:|---:|
| 4 m element, ambient-only (space-structures.md case) | 4 m | **200 µm** |
| Radiator wing, optimistic sizing | 20-32 m | **1.0-1.6 mm** |
| Radiator wing, realistic sizing | 53-110 m | **2.65-5.5 mm** |
| 400 m monolithic structure (space-structures.md disqualified case) | 400 m | **20 mm** |

**The radiator-driven gradient (1-5.5 mm) is 5-28x larger than the ambient-only 4 m-element case the sparse-array architecture was designed around, but still 3.6-20x smaller than the disqualified 400 m monolithic case.** It sits in an uncomfortable middle zone: too large for the kind of correction that made the "small element" argument work in the first place. CHARA-heritage piezo delay-line stages (already the project's cited precedent for fine correction) are characteristically **tens-of-microns travel devices**, not millimeter-travel devices — I did not find a specific published CHARA total-travel spec beyond the previously-cited 0.2 nm *resolution* figure, so this is an engineering-judgment flag, not a verified number, but it's consistent with how piezo stack actuators are built generally. A 1-5.5 mm deformation is very likely **1-2 orders of magnitude beyond what that class of fine actuator can absorb directly.**

**What this means concretely:** if the radiator is rigidly bolted to the same optical bench as the lasing element, its own thermal expansion — which doesn't itself need to hold optical phase — can still transmit a bending moment or CG shift through the mount that tilts or displaces the optic by more than the fine-correction stage's travel allows. The most credible mitigations, none of which is validated by any cited precedent:

1. **Mechanical/thermal decoupling** — a low-conductivity, kinematically-isolating mount (flexure joint) between radiator and optical bench, so radiator CTE growth doesn't transmit into the optic. Plausible engineering practice (used routinely to isolate optical benches from thermal/vibration sources on the ground and on JWST-class instruments), but not demonstrated at this power/mass scale in a free-flying context.
2. **Physical separation** — fly the radiator as its own small spacecraft, co-located with (not rigidly attached to) the lasing element, connected only by a flexible coolant line. This solves the phase-coupling problem but reopens the formation-flying control problem `space-structures.md` already flagged as the project's single biggest pacing item — now for 3,100 *pairs* of co-flying bodies instead of 3,100 single elements.
3. **A coarser secondary correction stage** layered between the fine piezo actuator and the rigid structure, sized for millimeter-range travel at lower bandwidth. Real actuator technology exists for this (voice-coil or stepper stages), but integrating a second correction loop into an already-unproven real-time phase-lock architecture (Section 6 of `coherent-optics.md`) is additional, uncosted complexity.

None of these is a new physical mechanism — they're all real engineering approaches used elsewhere — but none has been demonstrated in this specific combination (kW-scale continuous heat rejection, nm-scale phase requirement, free-flying small spacecraft), and the "just bolt a standard radiator on" naive approach is the one option this arithmetic rules out.

---

## 4. Verdict

**Is element-level thermal management at this power density (a) straightforward, (b) a real challenge with no new physics, or (c) unprecedented?**

**(b), leaning toward the harder end of (b).** Every individual piece of hardware — liquid cooling loops, heat pipes, deployable radiators, active thermal control of a solar-facing spacecraft — is real, flown, or at minimum lab-demonstrated technology (Section 2). No new physics is required anywhere in this analysis; Stefan-Boltzmann radiation, CTE-driven thermal expansion, and liquid-cooled diode packaging are all textbook-and-flight-proven. But three compounding factors push this well past "scale up what already exists":

1. **The heat source itself doesn't exist yet at the power this needs.** `coherent-optics.md` already flagged that true coherent beam combining tops out at ~10 kW demonstrated; this document's 600-1,200 kW/element waste-heat figure assumes a laser channel that is itself a 60-120x extrapolation beyond the current state of the art. There is, today, no hardware anywhere that generates this much waste heat from a near-diffraction-limited coherent source to even test a radiator against.
2. **The radiator that heat load requires is 1-3 orders of magnitude larger in area than the optic it serves**, and doesn't fit the array's own sparse-packing geometry at the fill factor and spacing the optics team already chose (Section 2c) — a genuine, previously-uncaught systems conflict between two already-adopted design choices.
3. **Rejecting that heat actively threatens the phase budget the whole architecture depends on** (Section 3): the radiator-driven thermal gradient is small enough not to be obviously disqualifying (unlike the 400 m monolithic case), but large enough to exceed the travel range of the fine-correction actuator this project already planned to use, meaning it needs its own dedicated mitigation, not a rounding adjustment.

**On Parker Solar Probe as precedent — explicitly flagged as weaker than it first appears.** PSP is real, flown, and does operate at far higher relative solar flux (~475x Earth's) than Helios's 0.4 AU elements (~6.25-6.6x Earth's) — but PSP's thermal problem is *categorically different*, not just a smaller version of the same problem. PSP's heat shield handles ambient solar flux passively, with no moving parts. Its one *active* thermal-rejection system — the solar-array cooling loop — moves only 6,000 W (Section 2b), which is 100-200x smaller than the 600-1,200 kW a single Helios element must reject continuously, and PSP does not need to hold any part of its structure to a nanometer-scale coherent phase front while doing so. **PSP proves passive survival at extreme flux and demonstrates one real precedent for active near-Sun heat rejection at watt-to-kilowatt scale — it does not provide precedent for continuous, hundred-kilowatt-class active heat rejection from a phase-critical structure, which is the actual Helios problem.** Citing PSP as reassurance for this specific gap would be a category error; it's better cited as the reason passive survival is *not* the hard part here.

---

## Recommendation

1. **Do not treat per-element thermal management as solved by "MESSENGER/PSP-class thermal design," and do not fold the radiator into the existing 200-500 kg/element mass placeholder.** Re-run `space-structures.md`'s launch-mass and Starship-flight-count math with a dedicated thermal-mass line item of 4-120 t/element (Section 2d), and flag the resulting mass/launch-count blowup to the orbital-architecture and space-structures teams before any further downstream planning treats N~3,100 as mass-closed.
2. **Commission a dedicated radiator-array packing study.** Section 2c's finding that realistic per-element radiator area (2,800-12,000 m²) exceeds the average per-element array "cell" (63 m²) by 44-190x is a direct conflict with the ~20% fill-factor, ~4 m-element sparse-array geometry `coherent-optics.md` already adopted. This needs to be resolved — likely via out-of-plane radiator orientation, larger element spacing (lower fill factor, which coherent-optics.md already flagged as directly costing throughput), or fundamentally rethinking per-element power (smaller elements, more of them, less waste heat each) — before the array geometry can be considered closed.
3. **Treat the radiator-to-optic thermal-mechanical coupling (Section 3) as a named, tracked risk item, not an assumed-solved extension of the ambient CTE analysis.** The 1-5.5 mm radiator-driven deformation estimate is large enough to exceed typical piezo fine-actuator travel by 1-2 orders of magnitude; a decoupled-mount or coarse-secondary-actuator solution needs its own design and, ideally, its own bench-level demonstration before being assumed into the phase-control architecture.
4. **Do not let the per-element power target (~400 kW optical) get locked in without a companion thermal closure study.** This document's headline number — that a single element must reject more heat than it emits as light, using a radiator 1-3 orders of magnitude larger than its own aperture — is exactly the kind of finding that should feed back into the optics team's element-count/element-power trade (more, smaller, lower-power elements vs. fewer, larger, higher-power ones), which as of `coherent-optics.md` was set by aperture-synthesis and beam-combining considerations alone, without thermal input.

---

## Gap honesty

| Bucket | Item |
|---|---|
| **Real today** | Liquid cooling loops and heat pipes for high-power diode arrays (2,000 W demonstrated per module); real spacecraft radiators at 100-460 W/m² (ISS-actual to idealized 300K blackbody); real specific-mass figures for flown/near-flown radiator panels (1.45-10 kg/m²); Parker Solar Probe's active 6,000 W solar-array cooling loop at extreme solar flux; MESSENGER-class passive sunshade survival (already established in `space-structures.md`); Stefan-Boltzmann radiative-transfer physics and CTE-driven thermal expansion (textbook, independently re-derived here as in `space-structures.md`) |
| **Reasonable extrapolation (no new physics, real engineering lift)** | Scaling liquid-cooled diode thermal packaging from single kW-class modules to the ~10-20 bundled modules a 400 kW element likely requires (mirrors the extrapolation `coherent-optics.md` already flagged for the laser itself); building a deployable radiator sized to 2,800-12,000 m² per element using heat-pipe or pumped-loop technology that exists today at smaller scale; a mechanically-decoupled radiator mount extending JWST-class thermal/vibration isolation practice to a free-flying laser element |
| **Genuine open problem, no current path shown by this analysis** | Rejecting 600-1,200 kW continuously (no duty-cycle relief, unlike every cited DoD directed-energy precedent) from a structure whose radiator must be 1-3 orders of magnitude larger than its own optical aperture, while simultaneously holding that same structure to a 76 nm RMS phase budget — no cited source addresses this combination, because no hardware combining kW-plus-continuous heat rejection with nanometer-scale coherent phasing has been built at any scale, let alone this one; the radiator-vs-array-packing conflict (Section 2c) has, as far as this search found, never been raised in any prior Helios document or any external SBSP/DEW literature reviewed here |

---

## What still needs research

1. **A dedicated element-power/element-count re-trade including thermal cost**, feeding this document's waste-heat and radiator-area numbers back into `coherent-optics.md`'s aperture-synthesis math — the current ~400 kW/element, ~4 m, ~3,100-element point was set without any thermal input, and this document suggests it may not survive one.
2. **Resolve the radiator-vs-fill-factor packing conflict** (Section 2c) with the optics and space-structures teams — likely requires either accepting lower fill factor (direct throughput cost, already flagged as unrecoverable in `coherent-optics.md`), out-of-plane radiator geometry (new station-keeping/torque implications), or smaller/more-numerous/lower-power elements.
3. **A bench-level (not just paper) study of radiator-to-optical-bench mechanical/thermal decoupling** under a representative continuous kW-class heat load, measuring actual transmitted deformation at the optic mount — Section 3's 1-5.5 mm estimate is a first-principles CTE calculation, not a measured result, and the real number depends heavily on mount design choices not analyzed here.
4. **Pin down real specific-mass and rejection-rate figures for a purpose-built, phase-compatible (rigid, non-droplet) radiator design at this scale** — the ~7x spread across cited sources (1.45-10 kg/m²) and ~3x spread in realistic rejection rate (100-300 W/m²) each directly multiply into the mass and area conclusions above; a dedicated engineering study (not secondary literature synthesis) would narrow both substantially.
5. **Confirm or refute the liquid-droplet-radiator phase-incompatibility judgment call in Section 2d** — flagged here as a reasoned engineering assumption, not a verified finding; no source directly addressed whether an LDR's droplet stream could be engineered to avoid contaminating or perturbing an adjacent coherent optical path.
6. **Independently verify actual CHARA/VLTI-class piezo delay-line total travel range** (as opposed to the already-cited 0.2 nm resolution figure) — this document's claim that radiator-driven deformation exceeds fine-actuator travel by 1-2 orders of magnitude rests on a general engineering assumption about piezo stack travel, not a specific cited spec, and should be checked against real delay-line hardware documentation.
7. **A first real single-element test article**, as proposed below, is itself the highest-priority open item — nothing in this document substitutes for actually building and thermally loading one channel.

### Proposed first milestone: single full-power, full-thermal-load element test

Before N~3,100 scaling makes sense, a single test article needs to demonstrate, together, not separately:

1. **Sustained (hours-to-continuous, not pulsed) ~400 kW near-diffraction-limited coherent optical output** from one element-equivalent channel, at 25-40% wall-plug efficiency — itself already the pacing item flagged in `coherent-optics.md` (a ~40-120x extrapolation beyond the ~10 kW true-CBC state of the art), and a precondition for having any real waste heat to test a radiator against.
2. **A flight-representative radiator** — not a ground chiller loop standing in for infinite heat sink, but an actual radiating panel (at least a representative sub-scale fraction of the ~2,800-12,000 m² full-scale estimate) operating in a thermal-vacuum chamber under solar-simulator illumination reproducing the ~8,500-8,950 W/m² 0.4 AU flux and a deep-space-cold sink simultaneously (a large facility class — e.g., NASA Glenn's Space Power Facility or equivalent — would be needed for a meaningfully-sized panel), demonstrating **steady-state, continuous** (not duty-cycled) rejection at the required rate.
3. **Real-time interferometric phase-front measurement across the element during full-power thermal operation**, from cold start through steady state, confirming measured wavefront/OPD error stays within the 76 nm RMS budget (with whatever correction stage is actually in the loop) — i.e., proving Section 3's coupling concern doesn't materialize in practice, not just bounding it on paper.
4. **A measured mass closure** for the complete thermal system (radiator, coolant loop, pumps, structure, isolation mount) against the 200-500 kg/element (or 50-150 kg at high-N) placeholder in `space-structures.md`, to replace this document's estimated 10-400x overrun with a real number.
5. **Only after single-element success**, a 2-3 element formation-flying integration test (extending `space-structures.md`'s own Phase 1 recommendation) specifically checking whether adjacent elements' now-much-larger radiators can be packed and oriented at the array's chosen fill factor and spacing without mutual shadowing, beam clipping, or cross-element parasitic IR heating — the geometric conflict Section 2c identifies has no answer until this is tested with real hardware, not just areal arithmetic.

---

*Sources consulted (via web search, current as of July 2026): ISS External Active Thermal Control System radiator specifications (Yendler, AIAA/USU Small Satellite Conference 2020; spacecomputer.io); spacecraft radiator engineering rules of thumb (Atomic Rockets/projectrho, flagged as secondary/order-of-magnitude only); NASA NTRS carbon-carbon composite heat-pipe radiator test report (19980236936); lightweight heat-pipe radiator panel study for lunar fission surface power (ResearchGate); review of advanced radiator technologies for spacecraft power systems (ResearchGate); liquid droplet radiator concept papers (NASA TM 89852, Wikipedia, ScienceDirect); thermal management strategies for high-power semiconductor pump lasers (ResearchGate); vascularized liquid-metal cooling for kW-class laser diode arrays (ScienceDirect); DoD directed-energy weapon thermal management overviews, including HELCAP/Songbow duty-cycle characteristics (Mobility Engineering Technology, DSIAC); Parker Solar Probe active solar-array cooling loop ("Cool Power," JHUAPL; eoPortal PSP mission page). Figures inherited without re-verification from this project's own prior documents are cited as such (`coherent-optics.md`, `space-structures.md`, `power-conversion.md`).*
