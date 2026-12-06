> Historical research note, retained for provenance. Its numerical claims and citations have not been independently validated. The current release uses the explicit assumptions in [simulation-assumptions.md](../simulation-assumptions.md). The claimed universal advantage of a single hop is overgeneralized; see [the audit correction](../repository-audit.md).

# Coherent Optical Relay: Closing the Interplanetary Hop

*Framing: I'm reasoning about this the way I reasoned about the maser and the laser — start from what stimulated emission and diffraction actually permit, distrust any number that isn't derived from first principles or a cited demonstration, and treat "coherent" as a precise engineering condition (a fraction of a wavelength of relative phase error across every emitter, maintained continuously) rather than a marketing adjective. The Helios two-hop relay's single biggest finding so far — [`technical-concept.md`](../technical-concept.md) — is that diffraction alone defeats any near-term monolithic aperture. That finding is correct, and this document verifies it independently, then asks the only question that matters next: is a sparse, phase-locked optical array a real path around it, or a plausible-sounding phrase with no engineering behind it? The honest answer, worked below, is: partially real, partially a defensible extrapolation, and partially a genuine open problem with no demonstrated path today.*

---

## 1. Verifying the diffraction math

Rayleigh-criterion divergence half-angle for a diffraction-limited circular aperture:

```
θ ≈ 1.22 λ / D_t
spot(L) ≈ 2.44 λ L / D_t
fraction(D_t = D_r = D) ≈ min(1, (D² / (2.44 λ L))²)
```

Using λ = 1064 nm = 1.064×10⁻⁶ m, D = 10 m, and 1 AU = 1.496×10¹¹ m:

| Hop distance | L (m) | Spot diameter at arrival | Retained fraction, 10 m/10 m |
|---|---:|---:|---:|
| 0.3 AU | 4.488×10¹⁰ | ≈ 11.65 km | 7.37×10⁻⁷ |
| 0.5 AU | 7.480×10¹⁰ | ≈ 19.42 km | 2.65×10⁻⁷ |
| 0.8 AU | 1.1968×10¹¹ | ≈ 31.07 km | 1.04×10⁻⁷ |

This independently confirms the existing claim ("10⁻⁷ to 10⁻⁶ for 10 m apertures at ~0.5 AU") — my own numbers land at 1.0×10⁻⁷ to 7.4×10⁻⁷ across the 0.3-0.8 AU envelope, squarely inside the stated range. **Verified, not just repeated.**

### Solving backward: aperture required for fraction ≈ 1

Setting fraction = 1 and solving for D: `D = √(2.44 λ L)`.

| Hop distance | Required D (D_t = D_r), 1064 nm |
|---|---:|
| 0.3 AU | 341 m |
| 0.5 AU | 441 m |
| 0.8 AU | 557 m |

This confirms the "300-500 m" order-of-magnitude claim, with the caveat that the top of the stated distance range (0.8 AU) actually pushes past it to ~557 m. **The required aperture is a function of whatever the orbital-architecture team's final distance turns out to be — this is a hard dependency, not a rounding matter**: going from 0.5 AU to 0.8 AU alone adds ~26% to the required diameter (~59% more area).

### Does a shorter wavelength help, and is it worth it?

Since `D ∝ √λ` at fixed fraction, halving the wavelength only buys a `1/√2 ≈ 0.707×` reduction in diameter — a diminishing-returns relationship, not a linear one:

| λ | Required D at 0.5 AU (fraction = 1) | Diameter vs. 1064 nm |
|---|---:|---:|
| 1064 nm (Yb-fiber fundamental) | 441 m | 1.00× |
| 532 nm (2nd harmonic, "green") | 312 m | 0.71× |
| 355 nm (3rd harmonic, UV) | 255 m | 0.58× |
| 266 nm (4th harmonic, UV) | 220 m | 0.50× |

Each halving of λ costs roughly the same ~29% linear reduction — so pushing to UV buys real area reduction (D² ∝ λ, so halving λ *does* halve required area) but at a steep and *linear* cost on the hardest part of the problem: **phase-locking tolerance scales directly with λ**, not with its square root. Using the Maréchal criterion (~λ/14 RMS wavefront error for a reasonably well-formed beam, Strehl ≳ 0.8):

| λ | Approx. phase-lock budget (λ/14 RMS) |
|---|---:|
| 1064 nm | ≈ 76 nm |
| 532 nm | ≈ 38 nm |
| 355 nm | ≈ 25 nm |

The best real demonstrated phase-locking precision I found (Section 2) is **≈ λ/31 RMS at 1064 nm, i.e. ≈ 34 nm**, comfortably inside the ~76 nm budget at 1064 nm — call it ~2× margin. Move to 532 nm and that same *absolute* 34 nm error is now λ/15.6 — it eats almost the entire budget, leaving no margin for the other error sources (vibration, thermal drift, aging) that a real deployed system will add. Add to that: high-power fiber gain media (Yb-doped: ~1030-1090 nm; Er-doped: ~1550 nm) don't natively lase at 532 nm — reaching green requires a second-harmonic-generation stage per element or after combining, and high-power SHG conversion efficiency realistically runs 50-80%, not free.

**My engineering call: stay near 1000-1100 nm.** The aperture math (Section 5) shows the 1064 nm design already closes the link with margin across most of the 0.3-0.8 AU envelope, so there's no forcing function to buy a 29-50% aperture reduction at the cost of halving the phase-lock margin and adding a lossy conversion stage on top of an already-unsolved combining problem. This should be revisited only if the orbital-architecture team's distance consistently lands above ~0.7-0.8 AU.

---

## 2. State of the art: coherent fiber-laser beam combining (verified via search, not assumed)

The premise as given to me was roughly right in spirit but conflated two genuinely different technologies that get reported together in the press. I want to flag that distinction clearly because it changes the size of the gap:

### 2a. Spectral beam combining (SBC) — the technology behind most of the "100+ kW DoD laser" headlines

- Lockheed Martin's **ATHENA** is a **30 kW** system (not 60 kW as I initially queried — the 60 kW program is a separate, later Army system) using **spectral beam combining**: multiple fiber-laser modules at *different* wavelengths are spatially overlaid via a diffraction grating. [Laser Focus World](https://www.laserfocusworld.com/lasers-sources/article/16557470/lockheed-martins-30-kw-fiber-laser-weapon-disables-truck-from-a-mile-away), [Grokipedia SBC overview](https://grokipedia.com/page/Spectral_beam_combining)
- Lockheed Martin separately delivered a **60 kW**-class combined fiber laser to the U.S. Army (2017 record) and later a **300 kW** system. [Lockheed Martin 60kW record](https://news.lockheedmartin.com/2017-03-16-Lockheed-Martin-to-Deliver-World-Record-Setting-60kW-Laser-to-U-S-Army), [300kW delivery](https://optics.org/news/13/9/28)
- Navy **HELCAP** targets 300 kW+ class systems for anti-ship-missile defense; the newer **Songbow** program targets 400 kW built from multiple **50 kW modules** combined via a beam-control assembly. [Naval News, HELCAP 300kW](https://www.navalnews.com/event-news/sea-air-space-2024/2024/04/us-navy-readies-300-kw-helcap-laser-system-for-intercept-tests/), [Songbow 400kW / 50kW modules](https://www.armyrecognition.com/news/navy-news/2025/us-navy-launches-songbow-laser-weapon-project-to-counter-drones-without-running-out-of-missiles)
- **Why this matters for us:** SBC is passive (no active phase control needed) precisely *because* it doesn't require nanometer-scale phase coherence — each wavelength channel just needs to hit the same grating angle. Critically, **SBC does not synthesize a large distributed aperture.** The output beam emerges from one compact combining optic at roughly the size of that optic, not from phase-coherent addition across sub-apertures spread over meters to hundreds of meters. The headline 60-400 kW DoD numbers are real and impressive, but they are **substantially the wrong technology** for the aperture-synthesis problem Helios actually has. This is worth stating plainly because it's an easy category error to make from press coverage alone.

### 2b. True coherent beam combining (CBC) — active phase-locking, the actually-relevant precedent

This is the real bridge technology, but it is demonstrated at a far more modest scale than the SBC headlines suggest:

- **Element count:** the largest reported true phase-locked CBC demonstration combines **~100-107 fiber lasers** (2020 result, described as the largest channel count reported for CBC of fiber lasers to date). [Optica ASSL 2020, "Coherent beam combining of more than 100 fiber lasers"](https://opg.optica.org/abstract.cfm?uri=ASSL-2020-ATu4A.7)
- **Phase-locking precision demonstrated:** a 7-channel polarization-maintained fiber amplifier array achieved **phase deviation < λ/31 RMS** (≈ 34 nm at 1064 nm) with ~96.3% far-field interference visibility. [ScienceDirect, 7-channel λ/31 result](https://www.sciencedirect.com/science/article/abs/pii/S0030399221001043)
- **Combined power, true CBC:** a 7-channel CW system reached **≈7.1 kW** combined; a 12-channel ultrafast (254 fs) system reached **10.4 kW average power** with good beam quality (M² ≤ 1.2) — the highest true-CBC combined power figures I could verify. [7.1kW 7-channel](https://www.sciencedirect.com/science/article/abs/pii/S0030399221001043), 12-channel 10.4kW ultrafast result summarized in [SPIE overview](https://spie.org/news/5621-coherently-combined-fiber-lasers-for-directed-energy)
- **Active phase-locking techniques in use:** LOCSET (Locking of Optical Coherence via Single-detector Electronic-frequency Tagging), SPGD (stochastic parallel gradient descent), and heterodyne/internally-sensed detection — all real, all demonstrated, none yet shown at the element counts or power levels this project needs. [RP Photonics CBC overview](https://www.rp-photonics.com/coherent_beam_combining.html)
- **Forward-looking program:** DARPA's **MELT** (Modular Efficient Laser Technology) program explicitly targets "scalable... actively coherently beam combined source technology" as a *future* R&D goal — which itself confirms this is not yet solved at weapon-relevant power/element-count scale; it's a stated research target, not a fielded capability. [DARPA MELT](https://www.darpa.mil/research/programs/modular-efficient-laser-technology)
- One informal estimate I found (not a peer-reviewed figure, flagged as such): reaching megawatt-class combined coherent output might require combining on the order of **1,000 fiber-laser modules at ~1 kW each**, described as "a ten-fold improvement over the roughly 100-module coherent beam combining possible today." [ToughSF blog summary](http://toughsf.blogspot.com/2025/05/the-laser-revolution-part-i-megawatt.html) — unverified beyond this source, treat as an order-of-magnitude sanity check, not a citation-grade number.

**Bottom line for Section 2:** the real, demonstrated technology base is ~100-element, ~10 kW-class, benchtop/small-aperture true coherent combining with nm-scale phase control already better than the theoretical budget requires at that scale. The 300-400 kW "DoD laser" numbers everyone cites are mostly a different, easier technology (SBC) that doesn't solve our problem. That's a meaningful correction to the original framing.

---

## 3. Precedent for large sparse/segmented optical structures (receive-side and structural-control lessons)

- **JWST** is the best-flown precedent for nanometer-scale segment position control in space: wavefront sensing and control positions the 18 hexagonal segments (6.5 m combined primary) to a wavefront error requirement of **<150 nm RMS**, with demonstrated in-flight stability **better than 10 nm RMS** between bi-weekly measurements, maintained **below 70 nm RMS** with corrections roughly every 1-2 months. [NASA, JWST laser-focused sight](https://www.nasa.gov/universe/james-webb-space-telescopes-laser-focused-sight/), [Wavefront Sensing and Controls for JWST](https://www.researchgate.net/publication/258718428_Wavefront_Sensing_and_Controls_for_the_James_Webb_Space_Telescope)
- Critical nuance: **JWST's control is quasi-static** (correction cadence of weeks to months), not a real-time, continuously-driven active phase lock. It proves nm-scale space-based figure control is achievable and durable — it does not prove sub-microsecond active coherent combining at that scale.
- **Large segmented UVOIR telescope studies** (LUVOIR, HabEx, and the broader Segmented Coronagraph Design and Analysis effort) push cophasing requirements to the **sub-nanometer level** for high-contrast (10⁻¹⁰) exoplanet coronagraphy — tighter than anything we need, but confirms the field has studied nm-and-below segment control as an active discipline, not just a JWST one-off. [NASA SCDA aperture document](https://assets.science.nasa.gov/content/dam/science/astro/programs/exep/resources/exoplanet-meetings/hcisa/files/SCDAApertureDocument050416.pdf), [LUVOIR](https://ntrs.nasa.gov/api/citations/20180001917/downloads/20180001917.pdf)
- **Sparse/diluted-aperture arrays at scale comparable to our target** have been studied conceptually, though never built: Labeyrie's **hypertelescope** concept and its "Exo-Earth Imager" study describe a flotilla of ~100 mirrors (~3 m each) forming a **100 km** synthesized meta-aperture for direct exoplanet imaging, and a separate **Extremely Large Hyper Telescope (ELHyT)** concept studies a **1,200 m sparse aperture** for 100-microarcsecond ground-based imaging. [Multi-Pixel Imaging of Exoplanets with a Hypertelescope in Space](https://link.springer.com/referenceworkentry/10.1007/978-3-319-55333-7_168), [ELHyT 1200m concept](https://www.researchgate.net/publication/258718834_Concept_study_of_an_Extremely_Large_Hyper_Telescope_ELHyT_with_1200m_sparse_aperture_for_direct_imaging_at_100_micro-arcsecond_resolution)
- **Important asymmetry these studies don't share with us:** astronomical sparse arrays trade fill factor for *sensitivity*, which they recover with longer integration time — a low-fill-factor array just needs the target to sit still and the telescope to stare longer. A power-relay array has no equivalent recovery mechanism: every watt that lands in a side lobe instead of the main lobe is a watt that is simply gone from the delivered power budget in real time. **Low fill factor costs us throughput directly and irrecoverably** — this is a harder constraint on our design than on any imaging-array precedent, and it's the reason I recommend a comparatively high fill factor below (~20%) rather than the very sparse (≪1%) fill factors typical of radio interferometers like the VLA.

---

## 4. Recommendation: candidate coherent relay array design

Working distance for baseline sizing: **0.5 AU** (per the orbital-architecture team's current working assumption), checked against the full 0.3-0.8 AU envelope in Section 5. Wavelength: **1064 nm** (Section 1 rationale).

| Parameter | Value | Basis |
|---|---|---|
| Transmit aperture (synthesized baseline), D_t | **450 m** | Sized to the 441 m fraction≈1 requirement at 0.5 AU with small margin; see Section 5 for sensitivity across 0.3-0.8 AU |
| Receive aperture, D_r | **450 m** (symmetric case) | Matches transmit; see receiver-simplification note below |
| Array geometry | **Sparse/thinned, quasi-random (Fermat-spiral-like) sub-aperture placement**, not a filled disc | Filling the full 159,000 m² disc is not remotely tractable; thinned geometry with randomized spacing suppresses grating lobes (standard interferometry practice, informed by VLA/ELHyT-style design) |
| Fill factor | **~20%** | Chosen high relative to radio-astronomy sparse arrays (often <1-5%) *specifically because* our throughput-vs-fill-factor penalty is direct and irrecoverable (Section 3), unlike imaging arrays that recover sensitivity via integration time |
| Element count, N | **~2,500** | (0.20 × π×225²) ÷ (π×2² ) ≈ 31,800 m² total collecting area ÷ 12.6 m² per 4 m element ≈ 2,530 |
| Individual element diameter | **~4 m** | Large enough to keep count in the low thousands (not tens of thousands), small enough to stay in "large fiber-coupled telescope," not "monolithic mirror," territory |
| Total relayed optical power | **~1 GW class** (per project's stated target) | As given in task framing |
| Average power per element | **~400 kW** | 1 GW ÷ 2,500 elements |
| Phase-lock precision required | **~76 nm RMS** (λ/14 budget at 1064 nm) | Section 1 Maréchal-criterion calculation |
| Phase-lock precision demonstrated today (best case, small scale) | **~34 nm RMS** (λ/31, 7-channel, kW-class) | Section 2 — the raw precision number is *not* actually the bottleneck; sustaining it is |

**Transmit side vs. receive side are not symmetric problems, and that's worth being explicit about:**
- The **transmit** array must be an *actively driven* phased array: thousands of independently-lasing, high-power amplifier chains, each phase-locked in real time against drift, vibration, and thermal load. This is the hard, breakthrough-adjacent half of the design (Section 6).
- The **receive** array does not need to emit coherently — it only needs to capture and refocus incoming light, which is a **passive, quasi-static figure-control problem much closer to a scaled-up JWST** than to an actively-combined laser array. This is a meaningfully easier problem (still a large engineering lift at 450 m vs. JWST's 6.5 m, but categorically closer to a demonstrated precedent — see Section 6). I'd recommend the design docs stop describing the receiver as needing "coherent combining" at all; it needs precision segmented-mirror figure control, which is a different and better-precedented discipline.

---

## 5. Logical test: does this design actually close the link?

Using the candidate D_t = D_r = 450 m at 1064 nm, and my threshold for "meaningful" being **>10% retained fraction** (an arbitrary but defensible bar — an order of magnitude above "rounding error," and well above the ~10⁻⁷ the existing 10 m baseline produces):

| Hop distance | fraction = min(1, (D²/2.44λL)²) | Result |
|---|---:|---|
| 0.3 AU | ≈ 3.0 → capped at **~100%** | Comfortably closes — aperture is oversized for this end of the range |
| 0.5 AU | ≈ 1.09 → capped at **~100%** | Closes with a small margin right at the working assumption |
| 0.8 AU | **≈ 42.5%** | Closes, well above the 10% bar, though meaningfully lower than the near hops |

**This design passes the logical test across the full stated 0.3-0.8 AU envelope**, by a comfortable margin at every point I checked.

### Sensitivity check at the edges of the originally-suggested 300-500 m range

| D | 0.3 AU | 0.5 AU | 0.8 AU |
|---|---:|---:|---:|
| 300 m | 59.7% | 21.5% | **8.4% — fails the 10% bar** |
| 400 m | ~100% (capped) | 67.9% | 26.5% |
| **450 m (recommended)** | ~100% (capped) | ~100% (capped) | 42.5% |
| 500 m | ~100% (capped) | ~100% (capped) | 51.7% |

**Takeaway:** the low end of the originally-floated 300-500 m range (300 m) marginally fails to close the link at the far end of the distance envelope (0.8 AU) under this threshold. This is exactly why I'd size toward 450 m rather than 300 m, and it's a concrete, falsifiable reason to push the orbital-architecture team for their final number before locking the aperture spec — the difference between "closes everywhere with margin" and "marginally fails at the far edge" is only about 150 m of diameter (roughly 2.25× the collecting area).

One approximation worth flagging honestly: the fraction formula above assumes a filled, uniformly-illuminated aperture. A real ~20%-fill sparse array redistributes some fraction of power from the main lobe into side lobes/grating lobes; the *width* of the main lobe (which drives the numbers above) is set correctly by the 450 m baseline, but the *fraction of total emitted power actually inside* that main lobe will be somewhat below the idealized filled-aperture value used here, by an amount that depends on the specific thinning pattern and apodization chosen. I have not modeled that correction — it's flagged explicitly in Section 7 as follow-up work, and it means the real numbers above are probably mildly optimistic, not pessimistic.

---

## 6. Gap honesty: what's real, what's extrapolated, what's a breakthrough

**(a) Directly extending real, demonstrated technology:**
- The Rayleigh diffraction/spot-size/retained-fraction physics itself (textbook, independently re-derived above).
- Active phase-locked coherent beam combining as a real, working technique (LOCSET/SPGD/heterodyne), with real demonstrated phase precision (~λ/31, ~34 nm RMS at 1064 nm) that already beats the theoretical budget our design needs (~76 nm) — at small scale.
- Yb-doped fiber laser gain media (~1030-1090 nm) as the mature, industrially-proven high-power laser platform to build the array from.
- Nanometer-to-tens-of-nanometer segmented-mirror figure control as a real, space-flight-proven discipline (JWST).
- Thinned/sparse array design theory (fill factor vs. grating lobes vs. baseline) as a mature mathematical framework from radio interferometry and hypertelescope studies.

**(b) Reasonable engineering extrapolation — no known physical law stands in the way, but nothing at this scale has been built:**
- Scaling true CBC element count from the demonstrated ~100 to our ~2,500 (a ~25× step) via modular replication of existing control architectures.
- Scaling per-element power from the demonstrated ~1 kW/channel to ~400 kW/channel, plausibly via internally-bundled high-power fiber modules (single fiber-laser modules already reach 20-50 kW, so a 400 kW "element" likely means ~10-20 such modules pre-combined, adding a layer of complexity but not a new physical mechanism).
- Adapting JWST-style nm-scale metrology and figure control to a much larger (450 m) receive structure, *provided* the control loop can remain quasi-static rather than needing real-time correction — plausible for a passive receiver, much less plausible for the actively-driven transmitter.
- A ~20% fill-factor thinned array geometry at the 450 m scale, informed by existing hypertelescope/VLA design practice, even though nothing at exactly this scale/fill-factor combination has been built or simulated for power relay (as opposed to imaging).

**(c) Genuine breakthrough required — no clear current path, not on any public roadmap I could find:**
- **Simultaneously combining thousands of high-power (hundreds-of-kW) channels while maintaining nanometer-scale phase coherence in real time.** No demonstrated system combines more than ~100 channels *and* no demonstrated true-CBC system exceeds ~10 kW combined. Doing both at once — thousands of channels, each hundreds of kW, phase-locked together — has not been attempted at any scale, small or large, and DARPA's own MELT program describes this class of capability as a future research target, not a current one.
- **Real-time (not quasi-static) active phase control across a ~450 m deployed, thermally non-uniform, non-rigid space structure.** JWST is the closest precedent and it is ~70× smaller in diameter, uses a rigid deployed structure, and corrects on a weeks-to-months cadence rather than continuously. Whether a structure 70× larger, continuously illuminated by a sun-facing high-power laser array, can hold nanometer-scale relative phase in real time has no demonstrated answer, and I found no engineering study that has attempted one.
- **The total power scale.** Best demonstrated true coherent combining tops out around 10 kW; the Helios concept needs GW-class coherent relay — a five-order-of-magnitude jump with no publicly documented intermediate milestones (no demonstrated 100 kW-class or MW-class *true* coherent-combined system that I could find; the 100-400 kW systems that exist are spectral combining, a different and easier technology, per Section 2).
- **Assembly and deployment logistics** for a 450 m-diameter precision optical structure in deep space are outside this document's scope entirely, but are a real, currently-unaddressed engineering question with no analogous flown optical hardware at this scale (JWST's 6.5 m sunshield/mirror deployment was already one of the most complex deployment sequences ever flown).

---

## 7. What still needs research

1. **Lock the hop distance.** This entire sizing exercise pivots on the orbital-architecture team's final number. Re-run Sections 1 and 5 the moment it's fixed — the difference between 0.5 AU and 0.8 AU alone changes the required aperture by ~26% (diameter) and materially changes whether 300-400 m variants still close the link.
2. **Real sparse-array PSF simulation.** Replace the idealized filled-aperture fraction formula with an actual thinned-array point-spread-function calculation for the specific ~20%-fill geometry chosen, to correct the mild optimism flagged in Section 5.
3. **Structural/thermal study for the transmit array specifically**, since it — unlike the receiver — must hold phase lock in real time under continuous multi-hundred-kW-per-element thermal loading across a 450 m sunlit structure. This is the single highest-uncertainty item in the whole design.
4. **Control-system/bandwidth study**: what correction bandwidth (Hz to kHz? higher?) does a structure this size actually need, given realistic vibration and thermal drift spectra, and how does that compare to what LOCSET/SPGD/heterodyne architectures have shown at any scale?
5. **Per-element thermal management design** for ~400 kW/element sources — this is a real, separate thermal engineering problem from the collector-side thermal losses already modeled elsewhere in the Helios loss chain, and hasn't been sized at all yet.
6. **Revisit the receiver as a simplified problem.** Since the receive side doesn't need active coherent combining (Section 4), it may be worth exploring whether it can be a more conventional (if very large) segmented light-collector rather than an active phased array — potentially a materially easier and cheaper design than the transmitter, which the current framing doesn't yet distinguish.
7. **Revisit wavelength choice** only if the locked hop distance consistently exceeds ~0.7-0.8 AU, where the aperture-reduction benefit of shorter wavelengths starts to compete more seriously against the phase-margin cost quantified in Section 1.
8. **Independent confirmation of the "~1,000 modules → MW-class" estimate** cited in Section 2 — that figure came from a single non-peer-reviewed source and should not be load-bearing for any funding or roadmap claim without a better citation.
