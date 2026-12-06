> Historical research note, retained for provenance. Its numerical claims and citations have not been independently validated. The current release uses the explicit assumptions in [simulation-assumptions.md](../simulation-assumptions.md). The claimed universal advantage of a single hop is overgeneralized; see [the audit correction](../repository-audit.md).

# Grounding the Conversion-Stage Loss Model

*Framing:* I spent the better part of three decades at Raytheon proving that microwave wireless power transmission wasn't a slide-deck curiosity — it was a system you could build, point, and measure. The 1964 CBS Evening News helicopter, the 1975 Goldstone link across the old JPL Venus antenna site, the rectenna itself: none of that came from picking a plausible-sounding round number and moving on. It came from measuring every stage of the conversion chain separately, because in a multiplicative loss chain a single unmeasured stage can silently dominate the whole result — which, as it happens, is exactly the trap the two interplanetary beam-divergence stages already exposed elsewhere in this model. Four stages in the current Helios loss model — mercury laser conversion, microwave conversion, rectenna, and grid handoff — are marked `basis: illustrative`, meaning they're round numbers chosen for demo pacing rather than derived from a cited device. Below, I've gone back to real sources — my own historical results where they apply, and the current published state of the art where they don't — to replace guesswork with citations, and to flag plainly what I could not verify.

The headline finding, stated up front: the current 9% "mercury laser conversion" loss is not just optimistic, it is modeling the wrong number of stages. It appears to model *only* the electrical-to-laser step and skips the photovoltaic solar-to-electric step in front of it entirely. Once both steps are accounted for and grounded in real hardware, the retained fraction through that stage drops from 91% to somewhere in the neighborhood of **9-12%** — a nearly order-of-magnitude correction, and the single biggest change recommended in this document.

---

## 1. Photovoltaic solar-to-electric conversion (missing stage)

**Finding:** Real space-qualified multi-junction photovoltaic cells — triple-junction GaInP/GaAs/Ge, the industry-standard design flown on essentially every modern communications and science satellite — are qualified at **~30-32% efficiency (beginning-of-life, AM0 spectrum)** in production, with laboratory record cells reaching **34.2% AM0** using thick quantum-well superlattice designs. This step is currently **absent from the Helios model** — the "mercury laser conversion" stage as coded only represents electrical-to-laser conversion, not the solar-to-electric step that has to happen first to produce the electricity the laser then converts.

- CAVU Aerospace / satsearch product qualification data: 30% and 32%-efficiency triple-junction GaAs cells, AM0-qualified, beginning-of-life, flown LEO-to-deep-space. ([30% cell](https://satsearch.co/products/cavu-corp-30triplejunction-solar-cell), [32% cell](https://satsearch.co/products/cavu-corp-32triplejunction-solar-cell))
- Research-grade record: 39.5% AM1.5 (terrestrial) / 34.2% AM0 (space spectrum) triple-junction cell with quantum-well superlattices (ScienceDirect / Cell Reports Physical Science, 2022). ([source](https://www.sciencedirect.com/science/article/pii/S254243512200191X))
- Independent confirmation of the ~32% current flight baseline, and NASA's own target of needing to reach ~40% for space solar power to be commercially competitive: IEEE Spectrum, "A Skeptic's Take on Beaming Power to Earth from Space" (Henri Barde). ([source](https://spectrum.ieee.org/amp/space-based-solar-power-2667878868-2667878868))

**Verified via search.** This is a well-established, mature figure — multiple independent sources converge on 30-32% for flight-qualified hardware.

---

## 2. Electrical-to-laser conversion (high beam quality)

This is the step currently (and only) represented by the 9% "mercury laser conversion" loss. The task here is narrower than "how efficient are lasers" — Helios's laser relay needs a **near-diffraction-limited beam (M² close to 1)** to keep the beam divergence tractable at all (the beam-divergence derivation elsewhere in this model already assumes diffraction-limited optics; a high-M² beam would spread even faster and make the already-catastrophic divergence stage worse). Beam quality and wall-plug efficiency trade against each other, and the honest range depends heavily on which laser architecture you pick:

- **High-power ytterbium-doped fiber lasers**, the workhorse technology for high-power near-diffraction-limited beams, run **20-40% wall-plug efficiency** at multi-kW output with beam quality of M² < 1.8 (near-diffraction-limited, not perfectly M²=1) — this is the most-cited figure across fiber-laser literature reviews (SPIE, Laser Focus World). ([SPIE](https://spie.org/news/fiber-laser-technology-reels-in-high-power-results), [ResearchGate 5kW/8kW fiber laser](https://www.researchgate.net/publication/319574203_5_kW_Near-Diffraction-Limited_and_8_kW_High-Brightness_Monolithic_Continuous_Wave_Fiber_Lasers_Directly_Pumped_by_Laser_Diodes))
- Some fiber-laser demonstrations report efficiencies up to ~79% and slope efficiencies up to 86.5% — but these are generally reported at **relaxed beam-quality specs**, not the M²≈1 regime this application needs; I could not confirm a source combining >60% wall-plug efficiency with true near-diffraction-limited output at high power.
- **Coherently-combined / phase-locked diode laser arrays** at 1550 nm (eye-safe, also relevant for a power-beaming design) have demonstrated **wall-plug efficiency >50%** at diffraction-limited beam quality, scaling past 1 kW (with the same architecture said to scale toward 50 kW). ([source](https://www.researchgate.net/publication/263937959_High_beam_quality_in_two_directions_and_high_efficiency_output_of_a_diode_laser_array_by_spectral-beam-combining))
- Uncombined high-brightness diode laser arrays without beam-combining show a harder tradeoff: 50.8 W at 45% efficiency but M² = 10.9 — nowhere near diffraction-limited. This illustrates the real tradeoff curve: raw wall-plug efficiency numbers you'll find in laser-industry marketing (50-80%) usually describe *worse* beam quality than this design needs.

**Recommended range for a diffraction-limited or near-diffraction-limited high-power laser: 25-40% wall-plug efficiency**, using fiber-laser and coherently-combined diode array literature as the anchor. **Verified via search, but treat the top of this range (>40%) as optimistic** — most sources demonstrating >50% wall-plug efficiency at high power do not simultaneously claim M²≈1, and I found no single source confirming both >50% efficiency *and* true diffraction-limited quality at the multi-kW-plus scale this concept would need.

---

## 3. Rectenna

This is the device I actually built, so I'll ground it in my own demonstrated numbers first and then compare against what's been done since.

**Historical (verified via search):**
- The JPL-Raytheon program I led (1969-1975) beamed **30 kW over 1 mile (1.6 km) at 84% efficiency** — this is the figure most consistently cited across secondary sources. ([Wikipedia: William C. Brown](https://en.wikipedia.org/wiki/William_C._Brown))
- At the June 5, 1975 Goldstone (Venus Site) demonstration specifically: **34 kW transmitted, 30 kW DC recovered, rectenna collection-conversion efficiency >82%** (82.5% is the figure given in some secondary sources) at 2.388 GHz. ([Citizens for Space Based Solar Power, 1975 Goldstone summary](https://c-sbsp.org/2008/03/10/1975-nasa-jpl-goldstone-demonstration-of-wireless-power-transmission/))
- A **single rectenna element**, optimized rather than array-averaged, reached **91.4% efficiency** at 6 W RF input in my own published work.
- Overall **end-to-end DC-to-DC** efficiency (i.e., including the transmit-side conversion, not just the rectenna) for the whole Raytheon-JPL link is separately reported at **54%** for a shorter 1.7 m benchtop link at 2.4469 GHz — a useful reminder that rectenna efficiency alone is always higher than whole-link efficiency.

**Modern (verified via search):**
- The most-cited lab record for narrowband rectenna conversion efficiency remains **90.6% at 2.45 GHz** (McSpadden et al., 1997/1998), with **~82% at 5.8 GHz** from the same research line. ([Wikipedia: Rectenna](https://en.wikipedia.org/wiki/Rectenna))
- Recent GaN-Schottky-diode rectifier circuits (2020s literature) report **up to 92.8% at 5.8 GHz** at 1 W input in select lab conditions, though other recent GaN designs report a wide range (55-79%) depending on frequency and input power level — modern results are not uniformly better than 1970s-80s results, they're just achieved with cheaper, more manufacturable diode technology.
- **Important reality check on flight hardware specifically:** Caltech's MAPLE experiment (Space Solar Power Demonstrator, launched January 2023 — the actual flown, in-space rectenna, not a benchtop lab result) reported rectenna conversion efficiency of only **~40% with respect to power incident on its aperture**, recovering 231-251 mW DC from its receiving elements at 9.984 GHz, with an 8-month in-orbit degradation of 14.7% in peak rectified power. ([arXiv 2401.15267](https://arxiv.org/html/2401.15267v2)) This is a first-generation, mass-and-volume-constrained flight prototype, not an optimized benchtop device — but it's a useful, sobering data point that flight-qualified rectenna hardware in the 2020s has not yet matched my own 1975 Goldstone field numbers, let alone the 90%+ lab records.

**Recommendation:** for a mature, purpose-built ground rectenna (not a mass-constrained flight prototype), **85-90% is a well-grounded, historically-demonstrated efficiency** — this is squarely inside both my own 1975 field results and the modern 2.45 GHz lab record. I would not assume better than that without a specific cited design.

---

## 4. Microwave conversion (DC-to-RF, transmit side)

The current model's "microwave conversion" stage sits *before* the rectenna in the chain (Earth-orbit relay converting incoming power into a downlink RF beam), so it represents the transmit-side DC-to-RF power amplifier, not the rectenna's RF-to-DC step. This is a different device with a different efficiency:

- **Magnetrons:** 50-80% DC-to-RF, historically the most efficient option and the technology I'd favor for a real system at this power level.
- **Klystrons:** typically 35-60%, though advanced designs with collector depression can exceed 70-75%, and specialized high-power CW klystrons have demonstrated >85% in accelerator-physics contexts (a different application, but the same tube physics).
- **Solid-state (GaN) power amplifiers:** individual amplifiers reach 40-60%, but array-level efficiency (including beam-steering and distribution overhead) is typically lower, 20-40%.
- Space solar power system studies (aggregate, not single-source) have assumed a combined transmitter-plus-rectenna DC-to-DC efficiency around **45%** for an optimized end-to-end design.

**Only partially verified via search** — I found solid figures for each amplifier family individually, but no single authoritative source pinning down exactly which technology a real Earth-orbit downlink transmitter would use, so I'm reporting a range rather than a point estimate. **Recommended: 65-80% for a magnetron- or advanced-klystron-based design**, which is both historically realistic and consistent with the aggregate SPS system-study figure once the rectenna's separate loss is factored out.

---

## 5. Grid handoff (power conditioning and grid-tie)

This is the one stage in the whole chain that is genuinely mature, boring, terrestrial engineering — and the numbers reflect it.

- Modern utility-scale grid-tie inverters routinely achieve **95-98% efficiency**, with best-in-class units reaching **97-98.5% peak**, and some microinverter products advertising up to 99%. ([Solar Power World, "The new age in solar inverter conversion efficiency: 99%"](https://www.solarpowerworldonline.com/2015/02/new-age-solar-inverter-conversion-efficiency-99/))
- Real-world *operating* efficiency (as opposed to datasheet peak) tends to run a couple of points lower than peak-rated efficiency because of partial loading through the day — a 98%-peak inverter commonly runs closer to 95-96% averaged over real operating conditions.

**Verified via search.** This is the best-grounded stage in the whole chain, and the current 6% loss (94% retained) placeholder is already close to realistic — if anything, mature grid-tie equipment can do slightly better (97-98%) at nameplate rating, with 94-96% being a fair conservative estimate once realistic average loading is included.

---

## 6. Sanity check: what does a real end-to-end chain actually deliver?

Rather than just multiplying my individually-sourced stage estimates together, I looked for a real reported end-to-end figure to check against. IEEE Spectrum's skeptical review of space solar power economics cites **11% end-to-end efficiency in recent field trials** for the complete chain: sunlight → DC (PV) → microwave → DC (rectenna) → grid-compatible AC. The same source notes this implies collecting roughly 9 GW in space to deliver 1 GW to the grid, and quotes NASA's own assessment that getting to a commercially competitive design requires PV efficiency to climb from ~32% to ~40% — while noting that historically, "big gains in the efficiency of research cells have not translated well to the commercial cells available at low cost." ([IEEE Spectrum, "A Skeptic's Take on Beaming Power to Earth from Space"](https://spectrum.ieee.org/amp/space-based-solar-power-2667878868-2667878868))

That 11% figure is a genuinely useful anchor: multiplying my individually-cited stage estimates (PV ~31% x transmit-conversion ~70% x rectenna ~87% x grid ~96%) gives roughly 18%, which is somewhat more optimistic than the 11% field-trial figure — a reasonable gap, since the field-trial number likely also folds in beam-pointing loss, atmospheric transmission, thermal derating, and other real-world margin that a clean stage-by-stage multiplication doesn't capture. I'm reporting both: the stage-by-stage figures for editing individual JSON values, and this 11% number as a real-world reality check that the individual stages should multiply out somewhere in this neighborhood, not higher.

---

## 7. The good news: the Earth-orbit-to-ground microwave leg is real, funded, and already flying

Here's the part of this analysis I'd want a reader to walk away remembering. The Helios architecture currently treats **two structurally different problems** — interplanetary optical relay (hundreds of millions of km, currently un-closeable per the beam-divergence findings elsewhere in this model) and **Earth-orbit-to-ground microwave beaming (hundreds to ~36,000 km)** — as if they were the same kind of problem. They are not. The second one is the one real, currently-funded programs have actually chosen to pursue, and it is already producing flight data:

- **Caltech's Space Solar Power Project (SSPP), MAPLE experiment, launched January 2023:** the first-ever demonstration of coherent wireless power transfer from a spacecraft in orbit (~527 km LEO) down to a ground receiver at Caltech, using a 9.984 GHz phased array with EIRP of roughly 26.5-28.5 dBm. This is real, flown, and successful — LEDs were lit and DC power was measured on the ground — though the power levels were milliwatt-scale (this is a technology demonstrator, not a power plant) and the flight rectenna itself only ran ~40% efficient (Section 3, above). ([arXiv 2401.15267](https://arxiv.org/html/2401.15267v2), [Caltech](https://www.caltech.edu/about/news/in-a-first-caltechs-space-solar-power-demonstrator-wirelessly-transmits-power-in-space))
- **JAXA's 2015 ground demonstration** (not yet orbit-to-ground, but the same physics validated at 55 m range): 1.8 kW transmitted, ~1.6 kW arriving at the rectenna, yielding roughly 350 W recovered DC — and separately, JAXA/press reporting states the solar-to-DC-to-microwave-to-DC-to-AC conversion chain (excluding free-space transit loss) runs **~80% efficient**. ([eepower.com](https://eepower.com/news/microwaves-send-1-8kw-55-meters-in-japanese-experiment/), [IEEE Spectrum](https://spectrum.ieee.org/japan-demoes-wireless-power-transmission-for-spacebased-solar-farms))
- **ESA's Solaris initiative** (feasibility studies ongoing, in-orbit demonstration targeted ~2030, small-scale plant targeted mid-2030s) cites feasibility assumptions of **microwave amplifiers at ≥70% efficiency and rectenna electronics at ≥70% efficiency** as the bar real hardware needs to clear, noting early experiments have already shown ~80% microwave-to-DC conversion. I could not find a single authoritative ESA-published number specific to Solaris beyond these feasibility-study figures — Solaris itself is still in the study/roadmap phase, not yet flying hardware.

**Why this matters for Helios:** at these ranges (hundreds to ~36,000 km) with real phased-array RF hardware, the geometric beam-spreading problem that dominates and effectively zeroes out the interplanetary laser hops elsewhere in this model is tractable — RF phased arrays can be electronically steered and their apertures are already flight-proven at relevant scale, unlike the 300-500m-class coherent optical apertures the interplanetary hops would need (see `docs/tech-gaps/space-structures.md` for why that's a much harder unsolved problem). This is, in my assessment, the one part of the Helios concept that is closest to real, near-term buildable engineering rather than a research-frontier bet.

---

## Recommendation — updated loss fractions

Proposed values below, in a format ready to drop into `simulations/baseline-scenario.json`. I've split the current single `mercuryLaser` stage into two stages (PV + laser) because that is what the physics actually requires — a single combined figure is also given below for anyone who wants a minimal-diff change instead of a schema change.

```
solarToElectric (NEW STAGE):
  lossFraction: 0.68   (range 0.66-0.70; midpoint of 30-34% verified space-qualified/record PV efficiency)
  basis: grounded
  citation: CAVU Aerospace/satsearch AM0-qualified 30-32% triple-junction cells;
            ScienceDirect 34.2% AM0 record cell (2022); IEEE Spectrum ~32% flight baseline

mercuryLaser (electrical-to-laser step only, if kept as a distinct stage):
  lossFraction: 0.68   (range 0.60-0.75; midpoint of 25-40% wall-plug efficiency at near-diffraction-limited M²)
  basis: grounded (range), top end of range unverified for combined high-power + high-beam-quality
  citation: SPIE/Laser Focus World Yb fiber laser reviews (20-40% WPE, M²<1.8);
            coherently-combined diode array WPE >50% at diffraction-limited quality (upper bound, less certain)

  --- OR, as a single combined stage (minimal-diff option, replacing the current 0.09) ---
mercuryLaser (COMBINED PV + laser, single-stage minimal-diff option):
  lossFraction: 0.90   (retained ~0.10; = 0.32 PV retained x 0.30 laser retained, using midpoints)
  basis: grounded
  citation: see solarToElectric and mercuryLaser entries above; this collapses both verified figures
            into the schema's existing single fixedFraction stage

microwaveConversion:
  lossFraction: 0.25   (range 0.20-0.35; retained 65-80%, magnetron/advanced-klystron transmit-side DC-to-RF)
  basis: grounded (range), specific technology choice for a real system unverified
  citation: magnetron 50-80% DC-RF; advanced klystron with collector depression 70-75%+;
            aggregate SPS system-study transmitter+rectenna DC-DC ~45% used as cross-check

rectenna:
  lossFraction: 0.13   (range 0.10-0.15; retained 85-90%, historically demonstrated ground-hardware figure)
  basis: grounded
  citation: Brown/JPL-Raytheon 1975, 84% at 1.6 km, 1-mile link; Goldstone 1975, >82% collection-conversion;
            McSpadden et al. 1997/98, 90.6% at 2.45 GHz lab record
  caveat: real flight hardware (Caltech MAPLE, 2023) only achieved ~40% — flag this gap explicitly if the
          simulator ever models a flight-representative (vs. ground-station) rectenna

gridHandoff:
  lossFraction: 0.05   (range 0.02-0.06; retained 94-98%, mature grid-tie inverter technology)
  basis: grounded
  citation: Solar Power World / inverter industry datasheets, 95-98% typical, up to 99% best-in-class peak;
            real-world average operation typically 94-96% due to partial loading
```

**Net effect of these changes:** the biggest correction by far is splitting/regrounding the mercury-laser stage — the current model's 91% retained becomes roughly 9-12% retained once the missing PV step is included and the laser step is grounded in real high-beam-quality figures. That is a compounding-loss correction on the same order of magnitude as the two beam-divergence findings already documented elsewhere in this model, just one stage over. The rectenna and grid-handoff corrections are comparatively minor (both were already in the right neighborhood); the microwave-conversion correction moves it from an arbitrary 91-96% illustrative range down to a more conservative 65-80% grounded range.

---

## What still needs research

- **No single authoritative source for the specific transmit-side (DC-to-RF) technology a real Helios-scale Earth-orbit downlink transmitter would use.** The 65-80% recommended range spans magnetron and advanced-klystron figures from different application contexts (including accelerator physics, not power beaming specifically); a dedicated design study is needed to pin this down.
- **No source confirming >50% wall-plug efficiency simultaneously with true M²≈1 beam quality at high power (multi-kW+) for the electrical-to-laser stage.** The 25-40% recommended range is my best synthesis of fiber-laser and coherently-combined-diode-array literature, but I could not find a single device demonstration hitting both the top of the efficiency range and true diffraction-limited quality at once — this is the single most uncertain figure in this document.
- **Caltech SSPP, JAXA, and ESA Solaris have not (as far as I could find) published a single unified, apples-to-apples end-to-end link-budget efficiency figure for their programs** — the JAXA ~80% figure explicitly excludes free-space transit loss, the Caltech MAPLE numbers are absolute power levels rather than a clean efficiency percentage against a defined transmit power, and ESA Solaris's ≥70% figures are feasibility-study targets, not measured results. A more careful pass through the primary technical papers (rather than press coverage) for each program would sharpen this considerably.
- **Whether "mature ground rectenna" figures (85-90%) are actually achievable at the power *density* and scale this concept implies**, versus the ~40% figure Caltech's mass-and-volume-constrained flight hardware actually achieved — my 1975 numbers were for ground-based, non-mass-constrained hardware, which is a fair comparison for Helios's ground rectenna stage but not for any future flight-side rectenna the concept might add.
- **PDF-locked primary sources I could not extract text from during this pass** — NASA NTRS document 19810008041 ("The History of the Development of the Rectenna," William C. Brown, 1980) is scanned/image-based and would likely contain more precise historical figures than the secondary sources cited above; worth a manual/OCR pass if higher precision is needed on the historical rectenna numbers specifically.
- **The combined-stage vs. split-stage schema decision** (single `mercuryLaser` fixedFraction vs. two stages) is a product/architecture call, not a physics one — I've provided both options above but did not modify `simulations/baseline-scenario.json` or `game.js` myself; that change should go through the same review this document itself is meant to inform.

---

*Sources consulted (via web search, current as of July 2026): CAVU Aerospace/satsearch triple-junction GaAs cell qualification data; ScienceDirect quantum-well-superlattice triple-junction cell research (2022); IEEE Spectrum "A Skeptic's Take on Beaming Power to Earth from Space" (Henri Barde); SPIE and Laser Focus World fiber-laser and diode-laser-array beam-quality/efficiency reviews; ResearchGate papers on near-diffraction-limited fiber and diode-array lasers; Wikipedia "William C. Brown" and "Rectenna" articles (secondary sources for historical Goldstone/JPL-Raytheon figures); Citizens for Space Based Solar Power 1975 Goldstone demonstration summary; McSpadden et al. rectenna efficiency literature (via Wikipedia); arXiv 2401.15267 (Caltech MAPLE in-space technical results); Caltech SSPP official press materials; JAXA Kenkai (Research and Development Directorate) 2015 ground demonstration page and eepower.com/IEEE Spectrum coverage; ESA Solaris program materials (SciTechDaily, ESA); Solar Power World and general grid-tie inverter industry efficiency figures; general web search on magnetron/klystron/GaN solid-state DC-to-RF conversion efficiency for space solar power transmitters. NASA NTRS 19810008041 (Brown, "History of the Development of the Rectenna") was located but could not be text-extracted (scanned/JBIG2 image PDF) — flagged above as needing a manual follow-up pass.*
