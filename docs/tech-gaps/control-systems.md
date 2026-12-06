> Historical research note, retained for provenance. Its numerical claims and citations have not been independently validated. The current release uses the explicit assumptions in [simulation-assumptions.md](../simulation-assumptions.md). The claimed universal advantage of a single hop is overgeneralized; see [the audit correction](../repository-audit.md).

# Control Systems for a 3,100-Element Free-Flying Coherent Array

*Framing: I built my career on one idea — that you don't fight a noisy, uncertain system by demanding a noiseless sensor or a perfect actuator, you fight it by modeling the disturbance honestly and closing a loop around your best estimate of the state. That idea now runs the fringe tracker at the VLTI, correcting atmospheric and vibrational path-length noise in real time on exactly the kind of state-space, Kalman-filtered architecture I'd reach for here. But a filter is only as good as the disturbance model underneath it, and the prior analyses in this project stopped at "no one has combined coarse control, laser metrology, and fast correction into one free-flying system" without pricing out *why* that combination is hard or *how* hard, in Hz, in meters, in microseconds. That's the layer I'm adding: what actually shakes a free-flying 4m mirror at the nanometer scale, what bandwidth that demands, whether 3,100 of them is a bigger version of a solved problem or a different problem, and an honest verdict rather than another "needs more research" shrug.*

---

## 1. The disturbance environment and the bandwidth it actually demands

The fixed design point: 3,100 free-flying elements, ~4 m diameter, ~400 kW optical output each, holding **~76 nm RMS** relative phase (λ/14 at 1064 nm) continuously, indefinitely, with no rail and no atmosphere. Four disturbance channels matter; I worked all four from first principles and grounded the inputs against real hardware specs rather than assuming a number.

### 1.1 Reaction wheel / ACS jitter

Real reaction wheel disturbance is broadband, milli-newton-to-micro-g scale, with tonal peaks at wheel spin frequency and harmonics — typical wheel speeds of 1,000-6,000 rpm put fundamentals at 17-100 Hz with harmonics extending toward 1-2 kHz. This is well characterized in the reaction-wheel jitter literature and matches a widely cited flight result: a 1 Hz passive isolator between reaction wheels/cryocoolers and the optical bench brings induced wavefront error and line-of-sight jitter down to **below a few nanometers**, already inside our budget before any active loop runs. [NASA reaction wheel disturbance modeling](https://ntrs.nasa.gov/api/citations/20080039248/downloads/20080039248.pdf), [Reaction-wheel micro-vibration characterization](https://www.researchgate.net/publication/393898637_Characterization_Control_and_Mitigation_of_Reaction-Wheel_Micro-Vibrations_for_High-Resolution_Nano-Satellites_A_Flight-Qualified_Case_Study)

**This is why every real nm/pm-precision free-flyer (LISA Pathfinder, GRACE-FO, and the SILVIA concept below) avoids reaction wheels on the fine-controlled body entirely** and uses cold-gas or colloid micropropulsion instead — reaction-wheel jitter is a real, quantifiable disturbance, but the precedent for defeating it (passive isolation, or simply not using wheels on the phased element) already exists and already reaches near-budget performance. It is not the pacing disturbance here.

### 1.2 Micropropulsion actuation noise

Cold-gas microthrusters (Gaia, LISA Pathfinder heritage) deliver minimum impulse bits around **20 µN·s**, at pulse rates up to 100 Hz, and formation-flying literature sets a control-resolution target near **0.1 µm/s**. [Cold-gas micropropulsion survey](https://ui.adsabs.harvard.edu/abs/2002iaf..confE.785N), [Gaia flight-model thruster measurements](https://arc.aiaa.org/doi/10.2514/1.B35091)

Working this against a representative element mass — I'll flag 200-2,000 kg as an explicit sensitivity range, since neither prior document fixed a mass for a 4m/400kW element carrying its own power, thermal, and laser hardware:

| Element mass | Δv from one 20 µN·s impulse | Position drift over one 10 ms (100 Hz) cycle | Position drift if uncorrected for 1 full second |
|---|---:|---:|---:|
| 200 kg | 100 nm/s | 1.0 nm | 100 nm |
| 1,000 kg | 20 nm/s | 0.2 nm | 20 nm |
| 2,000 kg | 10 nm/s | 0.1 nm | 10 nm |

**A single thruster quantization event, on its own, does not force a fast loop** — even at 200 kg it stays under budget for close to a second uncorrected. Thruster granularity is a real constraint on the coarse stage's authority, but it is not what sets the correction bandwidth.

### 1.3 The disturbance nobody priced yet: recoil force from the element's own laser output

This is new to this analysis, not carried over from either prior document, and it's a direct consequence of this architecture being a *power relay* rather than an imaging array or a gravitational-wave detector — every prior formation-flying precedent (Proba-3, GRACE-FO, LISA Pathfinder, SILVIA) is low-power or passive.

A directed beam of optical power P imparts a recoil thrust F = P/c. At 400 kW per element:

```
F = 400,000 W / 2.998×10⁸ m/s ≈ 1.33 mN, continuous
```

That's a real, steady force — comparable in scale to a cold-gas thruster's own authority — but steady forces are trivially trimmed, exactly like solar-pressure momentum dumps are routine today. The control-relevant question is the *fluctuation*: if amplifier output power ripples by an assumed ~1% (a representative industrial fiber-laser stability figure, flagged explicitly as an estimate — I found no citation pinning this number for a 400 kW coherently-combined channel, because no such channel exists yet), the recoil force ripples by ~13.3 µN at whatever frequency the power fluctuation occurs at.

For a sinusoidal force of amplitude F₀ at frequency f acting on mass m, the resulting position oscillation amplitude is x = F₀ / (m(2πf)²) — inertia is a second-order low-pass filter. Solving for where this crosses the 76 nm budget at m = 1,000 kg:

```
(2πf)² = F₀ / (m × 76×10⁻⁹) = 13.3×10⁻⁶ / (1,000 × 76×10⁻⁹) ≈ 0.175
f ≈ 0.067 Hz
```

**Above roughly 0.07-0.1 Hz, a 1,000 kg element's own inertia already suppresses this specific disturbance channel below the budget with zero active correction.** Below that frequency, it's a real, budget-relevant slow drift that a loop must track down near DC. This is a genuinely counter-intuitive result worth stating plainly: the newest, most architecture-specific disturbance channel I could find turns out to be dominated by *sub-Hz* content, not the higher-frequency content CHARA fights.

One coupling worth flagging as a systems-engineering wrinkle with no precedent at all: real coherent-beam-combining systems (LOCSET/SPGD) often implement their phase dither by modulating pump-diode current, i.e., by modulating output power at the dither frequency (typically kHz-scale). On a bench-mounted demonstrator this is free — the optical table has effectively infinite reaction mass. **On a free-flying element, the phase-control system's own dithering becomes a mechanical disturbance input on itself**, at the same frequency the control loop is trying to correct at. No existing CBC demonstration has ever had to consider this, because none has been on a force-sensitive platform. This is a real, derivable-today coupling that "what still needs research" below calls out specifically.

### 1.4 Thermal transients

The space-structures analysis already derived that a single ~2 m element sees ~100 µm of thermal deformation over a 50 K swing — four orders of magnitude above the phasing budget, but "locally correctable" because thermal time constants (structural mass integrating against a few hundred W/m² of changing flux) run to minutes-to-hours, not sub-second. This is why JWST's real figure-control cadence is weeks-to-months, not real-time: **thermal drift lives so far below 1 Hz that it never competes for correction bandwidth against vibrational or force-fluctuation content.** I did not find or need a specific citation to state this — it follows from basic thermal mass/conductivity scaling and is consistent with the flown JWST cadence.

### 1.5 Attitude jitter coupled into phase, and a striking coincidence

An element that wobbles by a small tilt angle θ produces a wavefront (optical path difference) error across its own 4 m aperture of roughly (D/2)·θ. Setting that to the 76 nm budget:

```
θ ≤ 76×10⁻⁹ / 2 ≈ 3.8×10⁻⁸ rad ≈ 7.9 milliarcseconds
```

That number is worth sitting with: **Hubble's fine-pointing spec is 7 milliarcseconds RMS, with on-orbit performance around 2.5-5 mas** — i.e., a real, already-flown, already-exceeded spacecraft attitude-control precedent lands almost exactly on the tilt tolerance this array's phase budget independently demands. [Hubble pointing stability](https://ui.adsabs.harvard.edu/abs/1993STIA...9585747B/abstract) That's a genuinely reassuring data point: the *attitude* half of this problem, in isolation, is not a new regime — it's Hubble-class, already demonstrated, decades ago.

### 1.6 So what bandwidth does this actually demand, compared to CHARA's 100-130 Hz?

Pulling the four channels together: reaction-wheel jitter is passively isolated to near-budget already; thruster quantization noise doesn't force fast correction; the novel recoil-ripple channel is dominated by sub-1 Hz content; thermal drift is sub-mHz. None of that, on its own, demands anything like CHARA's 100-130 Hz.

But CHARA's 100-130 Hz isn't fighting broadband disturbance power either — it's damping specific resonances (atmospheric turbulence's Greenwood frequency, typically tens of Hz, plus mechanical rail/cart vibration modes). **The equivalent resonance concern here is the element's own lowest structural bending mode.** A lightweight 4 m deployable optic is not a rigid body; its first bending mode is a real unknown without a specific FEA (flagged below under "what still needs research"), but by analogy to comparable lightweight deployable-mirror and solar-array structures, a first mode anywhere from a few Hz to a few tens of Hz is plausible. If excited by residual thruster firing or attitude slews, that mode rings and must be actively damped at its own frequency, or the naive inertial-filtering argument above breaks down (resonance amplifies rather than attenuates).

**My call: target an active correction bandwidth of roughly 10-300 Hz** — the low end to track the genuinely slow (sub-Hz) drift channels identified above, the high end sized to damp a plausible structural resonance rather than to fight broadband vibration. That lands in the *same order of magnitude* as CHARA's 100-130 Hz, but for a different reason: CHARA is suppressing atmosphere-plus-rail vibration; this array would be suppressing its own structural resonance. The two problems are not physically identical, but they converge on a comparable number — which means CHARA/VLTI-class piezo hardware (0.2 nm resolution, 100+ Hz bandwidth) is very likely the right *class* of actuator, not an underpowered one. [CHARA/VLTI delay-line precision, cited in space-structures.md]

---

## 2. The control architecture for N ~ 3,100

### 2.1 Centralized vs. decentralized: working the actual latency budget

Light-speed one-way delay across the full 500 m aperture:

```
500 m / 2.998×10⁸ m/s ≈ 1.67 µs one-way, ≈ 3.3 µs round trip
```

Compare that to the period implied by the 10-300 Hz bandwidth derived above: 3.3 ms to 100 ms. **Light-speed propagation across 500 m is 1,000-30,000× shorter than the control period at any bandwidth this problem plausibly needs.** This is exactly the red herring the task framing anticipated: at a 500 m baseline, relativity is a complete non-issue. It would only start to matter for baselines of order 100s of km or bandwidths pushing into the MHz range — neither applies here.

The real latency budget is elsewhere, and there's a directly relevant precedent that already proves it: the GRAVITY/VLTI fringe tracker team's own published upgrade path was explicitly to improve control bandwidth "by switching to a synchronous real-time computer architecture" — i.e., **the actual bandwidth-limiting factor in the one real flown Kalman-filtered fringe tracker we have data on was electronics/software loop latency, not light travel time or sensor physics.** [GRAVITY fringe tracker bandwidth upgrade, SPIE](https://www.spiedigitallibrary.org/conference-proceedings-of-spie/9907/990721/Control-bandwidth-improvements-in-GRAVITY-fringe-tracker-by-switching-to/10.1117/12.2232019.short) That precedent transfers directly: a rad-hard flight ADC→FPGA→DAC→driver chain realistically costs tens of microseconds to low milliseconds of fixed loop latency — comparable to or larger than the light-speed delay itself, and the thing actually worth engineering hard.

Two other candidate bottlenecks, checked and largely ruled out:
- **Sensor integration time / noise floor**: heterodyne metrology signal strength scales favorably at *short* range — a 500 m link returns vastly more signal than GRACE-FO's 220 km link for the same transmit power, so integration times of microseconds should support the needed SNR at kHz-class rates. This is a favorable, under-appreciated point: the short baseline *helps* the metrology problem relative to the long-baseline precedent everyone cites.
- **Actuator response time**: piezo stages already demonstrate 20 kHz-class bandwidth (~50 µs response) — an order of magnitude faster than anything the 10-300 Hz target needs.
- **Raw compute throughput**: 3,100 independent 100-1,000 Hz control loops is 310,000-3,100,000 loop-updates/second in aggregate — trivial for a single modern FPGA or GPU. Centralization is not compute-limited either.

So centralization is not ruled out by physics, sensing, actuation, or raw compute. **What actually argues against a flat centralized architecture is reliability and communication topology, not latency**: a single hub tracking 3,100 individual cross-links is a single point of failure for the entire array, and it requires 3,100 continuously-pointed individual links into one node rather than a sparser local mesh. Published swarm-control literature is explicit that today's decentralized/consensus architectures hit real scaling trouble — communication bottlenecks and computational overhead — once swarm size exceeds roughly a few hundred agents. [Swarm intelligence for space robotics review](https://www.sciencedirect.com/science/article/pii/S0376042126000643) N ~ 3,100 sits past that demonstrated ceiling for *either* extreme (flat centralized or flat fully-decentralized).

**The honest architecture is hierarchical, not a choice between the two extremes**: partition the array into clusters of roughly 50-100 elements (30-60 clusters), each cluster closing a local decentralized consensus loop against its own neighbors and a shared local beacon — safely under the literature's several-hundred-agent ceiling per cluster — with a slower, coarser inter-cluster tier holding the clusters coherent against each other. This is the same pattern very-large-N radio interferometers (ALMA, SKA) use operationally, though neither needs nm coherence, so the analogy is architectural, not physical.

### 2.2 Sensor/actuator combination: what's measurement heritage vs. genuinely new

**Real, flown measurement heritage**: GRACE-FO's Laser Ranging Interferometer holds 1 nm/√Hz noise at 100 mHz against an 80 nm/√Hz requirement; LISA Pathfinder demonstrated 5.2 fm/s²/√Hz residual acceleration noise and 1 pm/√Hz displacement readout above 60 mHz. [GRACE-FO LRI in-orbit performance](https://www.researchgate.net/publication/334583352_In-Orbit_Performance_of_the_GRACE_Follow-on_Laser_Ranging_Interferometer), [LISA Pathfinder sub-femto-g results](https://link.aps.org/doi/10.1103/PhysRevLett.116.231101) Both prove laser heterodyne metrology can reach nm-to-pm *measurement* precision. But both do it at millihertz bandwidths over 220 km-to-million-km baselines — a completely different operating point from the 10-300 Hz, 500 m-scale regime this architecture needs. CHARA/VLTI prove the fast, short-range half (nm-class, 100+ Hz, meters of baseline) — but on a rail.

**Genuinely new (not demonstrated in any form)**: a closed *control* loop, not just a measurement, in which **both the actuated element and its position/phase reference are independent, thruster-controlled free bodies** — as opposed to CHARA's fixed rail (one side of the loop is Earth-fixed) or GRACE-FO/LISA's open-loop measurement-only architecture (nothing is being actively driven to a setpoint). Controlling a noisy body against a *noisy, moving reference* rather than a rigid one is the actual novel control problem, and no cited precedent — Proba-3, GRACE-FO, LISA Pathfinder, CHARA, or SILVIA below — has closed it.

One clarification worth making explicit, because it changes where R&D effort should go: **the fine actuator does not have to be a nm-precision mechanical stage moving the whole 4 m structure.** Real coherent-beam-combining systems already correct phase electro-optically — via fiber phase modulators or stretchers acting on the light itself, with control architectures reported as extensible to GHz-class steering speeds. [Internally-sensed optical phased array, Optica](https://opg.optica.org/ao/abstract.cfm?uri=ao-53-22-4881) That means the likely right design is: coarse spacecraft position/attitude control via thrusters (µm-to-mm class, Proba-3/SILVIA heritage) + fine phase trim via a mature, GHz-capable electro-optic fiber modulator, with the metrology sensor telling the modulator what to apply — **not** a new mechanical nm-actuator. The bottleneck is the sensing/reference-beacon loop closing against a moving target, not the actuator.

**SILVIA (JAXA, PASJ 2025, Pre-Phase A2, target launch early 2030s)** is the closest real precedent to this exact 3-tier stack and deserves to be a named data point in its own right, since it postdates and sharpens both prior Helios documents: three free-flying spacecraft, 100 m separations, targeting **sub-micrometer** relative-distance control by explicitly layering GNSS-class coarse ranging, inter-spacecraft laser interferometry, and low-noise micropropulsion — feeding toward DECIGO (gravitational waves) and LIFE (exoplanet imaging). [SILVIA, PASJ](https://academic.oup.com/pasj/article/77/5/1080/8238932) This is real evidence the *architecture* (not just the separate components) is already being engineered by a national space agency, on a concrete timeline — but it targets ~1,000 nm, roughly 13× coarser than the ~76 nm this project needs, with 3 spacecraft, not 3,100.

### 2.3 Does control complexity get worse, or more tractable, as N grows?

Both, in different places — and the two effects are worth separating rather than defaulting to "obviously harder."

**Per-loop physics: N-invariant, not worse-than-linear.** The phase-lock precision requirement (~76 nm RMS) is set by wavelength and Strehl target alone — it does not tighten as N grows. Using the standard phased-array coherence-efficiency form (efficiency ~ exp(-(2πσ/λ)²) for per-element RMS phase error σ), a properly decentralized architecture gives each element the *same single-body control problem* regardless of how many neighbors exist. Total system control effort scales linearly (O(N)) in the well-decentralized case, not worse — this directly rebuts the instinctive "3,100 must be proportionally harder than 100" framing.

**Fault tolerance actually improves with N.** Each element carries only 1/3,100 ≈ 0.032% of total delivered power. A handful of mistracking or failed elements barely dents the delivered beam. Contrast Proba-3's N=2: one spacecraft mistracking is a 50% system failure. This is a genuine, quantifiable advantage of scale that the prior documents didn't derive.

**What does get worse-than-linear: coordination and communication topology**, per the swarm-control literature's own explicit finding of scaling trouble above a few hundred agents in current decentralized schemes. That's not a per-loop physics problem, it's an integration/networking one, and it's exactly why Section 2.1 recommends a hierarchical (clustered) rather than flat architecture — clusters sized to stay under the literature's demonstrated ceiling, with a separate, slower inter-cluster tier absorbing the N-scaling.

**Bottom line: the physics of holding phase does not get harder at N~3,100 than at N~100. The systems-engineering and communications architecture does, and only past roughly the few-hundred-agent mark — which is a solvable, known kind of hard (hierarchical decomposition), not an open one.**

---

## 3. Honest, quantified verdict

**This is a reasonable 15-20 year extrapolation of demonstrated technology, not a control paradigm that doesn't exist today — with one specific sub-piece (N-scaling of decentralized coherent control past the demonstrated ~hundred-agent range) that is the actual pacing risk and could, if it doesn't scale as hierarchical decomposition suggests, push this into breakthrough-required territory.**

Here's the arithmetic behind that call, not a hedge:
- Every individual disturbance channel worked in Section 1 lands at or below the bandwidth CHARA/VLTI already correct at, for reasons that are physically different but quantitatively comparable (10-300 Hz vs. CHARA's 100-130 Hz).
- Light-speed latency, the one thing that could have made centralized control geometrically impossible, doesn't even come close to binding at this baseline (Section 2.1) — it's genuinely a non-issue, confirming the task's suspicion.
- The sensing precedent (GRACE-FO/LISA nm-to-pm measurement) and the fast-correction precedent (CHARA/VLTI piezo, 0.2 nm/100+ Hz) both independently clear the requirement at small scale, and the short 500 m baseline favors the metrology relative to the long-baseline precedents everyone cites.
- SILVIA is real, funded-track, agency-level evidence that the *combination* (not just the pieces) is already being engineered today, on an early-2030s timeline, for a 3-spacecraft, sub-micron case — one order of magnitude short of our precision, three orders of magnitude short of our element count.
- The one piece with zero precedent in any direction — closing a control loop where *both* the plant and the reference are free, thruster-controlled bodies — is a real gap, but it is a **specific, nameable, testable** gap, not a diffuse "this seems hard" gap. That's the difference between "needs a dedicated demo" and "needs a new theory of control."
- The N-scaling risk is the one item where I will not soften the honesty: existing decentralized swarm-control approaches are documented to struggle past a few hundred agents. Nothing in this analysis proves the hierarchical fix (Section 2.1) actually works at N~3,100 — it's a reasoned architectural answer, not a demonstrated one. If it fails, the honest reclassification is to breakthrough-required for the *coordination* layer specifically, not for the underlying nm-scale physics, which this section is confident about.

---

## Recommendation

**Architecture**: hierarchical/clustered decentralized control, not flat centralized and not flat fully-decentralized.
- Coarse stage: thruster-based 6-DOF station-keeping per element, Proba-3/SILVIA-class (µm-to-mm authority), explicitly using cold-gas or colloid micropropulsion, not reaction wheels, on the phased element itself.
- Fine stage: electro-optic fiber phase modulator (GHz-capable, mature telecom/CBC heritage) rather than a novel nm-precision mechanical actuator, driven by a local heterodyne laser-metrology signal referenced against 2-3 nearest neighbors plus a shared cluster beacon.
- Coordination: clusters of ~50-100 elements (30-60 clusters for N~3,100), each a self-contained decentralized consensus loop kept under the literature's several-hundred-agent scaling ceiling; a separate, slower inter-cluster metrology tier holds clusters coherent against each other.
- Target correction bandwidth: 10-300 Hz, same order as CHARA/VLTI but justified here by structural-resonance damping and sub-Hz drift tracking rather than atmospheric/rail vibration.

**Next milestone — "Coherent Cluster Demonstrator" (CCD)**, sized to be the actual next step past SILVIA and Proba-3, not a restatement of either:
- **N = 24-32 free-flying elements** — small enough to be buildable with today's smallsat-class hardware, large enough to be a first real test of many-body (not two-body, not three-body) decentralized coherent control, deliberately kept under the ~hundred-agent point where swarm literature says today's approaches start to strain, so the cluster-level architecture can be validated in isolation before the harder multi-cluster question is even attempted.
- **Baseline ~150-200 m** — at or modestly above Proba-3's demonstrated 150 m, but now among >2 bodies simultaneously, and closed to the *actual* phase-coherence precision rather than Proba-3's millimeter-class target.
- **Precision target: 76 nm RMS, sustained** — the real number this architecture needs, not a relaxed stand-in; already only ~2× tighter than the best small-scale CBC phase-lock demonstrated on an optical bench, so it's a legitimate stretch goal, not a fantasy one.
- **Duration: continuous coherent hold for ≥1 hour**, long enough to span a real thermal/attitude cycle, beyond Proba-3's "several hours" precedent in a harder (higher-precision, higher-N) regime.
- **At least one element must carry a real 1-10 kW-class fiber amplifier actually lasing**, not a passive retroreflector — every existing formation-flying and interferometry precedent (Proba-3, GRACE-FO, LISA Pathfinder, SILVIA) is low-power or passive, so none of them can test the recoil-force/power-ripple coupling derived in Section 1.3. This is the one piece of physics unique to a power-relay array that no adjacent field's demonstration can substitute for.
- **Control must be explicitly decentralized/hierarchical**, no single master spacecraft, specifically to generate real data on whether consensus-based coherent control holds at N in the dozens rather than N=2-3.
- **Location: LEO or cislunar** — matches current Proba-3/NOM4D-class precedent, deliberately avoids the 0.4-1 AU comms-lag and thermal complications for a first-generation demo; those get their own dedicated study once the control stack itself is validated.

This sits meaningfully beyond any currently funded program (SILVIA: N=3, sub-micron; Proba-3: N=2, mm-class) but is not a leap past them — it's the direct next rung, and it is the smallest experiment that actually tests the three things this document identified as unverified: many-body (not two/three-body) decentralized coherence, real precision (not relaxed), and real optical power (not passive).

---

## Gap honesty

| Bucket | Item |
|---|---|
| **Real today** | Kalman-filter state-space fringe tracking (VLTI/GRAVITY); CHARA piezo delay-line precision (12 nm residual, 0.2 nm resolution, 100-130 Hz); GRACE-FO/LISA Pathfinder nm-to-pm laser-metrology *measurement*; Proba-3 mm-class two-body free-flying *control*; cold-gas micropropulsion at µN·s impulse-bit precision (Gaia, LISA Pathfinder); GHz-class electro-optic fiber phase modulators (telecom/ground-CBC heritage); Hubble-class (~7 mas) attitude pointing stability, which independently matches this array's own tilt-tolerance requirement; SILVIA (JAXA Pre-Phase A2, PASJ 2025) as a funded-track mission concept explicitly targeting the combined 3-tier stack, N=3, sub-micron, 100 m baseline, early 2030s |
| **Reasonable extrapolation (10-20 yr, no new physics)** | Tightening SILVIA's sub-micron target ~10× to reach ~76 nm; scaling free-flying coherent control from N=2-3 to N~20-100 via hierarchical decentralized consensus, contingent on the CCD milestone above validating the approach; extending heterodyne metrology bandwidth from GRACE-FO/LISA's mHz regime to the 10-300 Hz regime this array needs (favored, not disfavored, by the much shorter 500 m baseline); substituting electro-optic fiber-phase-modulator fine correction for a novel mechanical nm-actuator, leveraging mature ground-CBC control-loop designs |
| **Breakthrough-required (no current flight or ground demonstration, no public roadmap)** | A closed-loop nm-precision control system where both the actuated body and its reference are independent, thruster-controlled free bodies (never closed in any form, at any N); decentralized/hierarchical coherent-phase control at N in the thousands — past the several-hundred-agent point where current swarm-control literature documents real scaling breakdown, and untested even at the hundreds scale for optical-phase coherence specifically; coupling between the phase-control loop and the element's own multi-hundred-kW output (Section 1.3's recoil-force/power-ripple channel) — a disturbance with no precedent in any existing coherent-combining demonstration, because none has ever been on a force-sensitive (non-bench-mounted) platform |

---

## What still needs research

1. **A real structural FEA of a candidate 4 m sparse-array element**, to replace Section 1.6's "plausible few-to-tens-of-Hz" placeholder for the first bending mode with an actual number — this single figure sets whether the 10-300 Hz bandwidth target is right, too low, or too high.
2. **A measured (not assumed) power-stability spectrum for a coherently-combined ~400 kW fiber-amplifier channel**, since Section 1.3's ~1% ripple figure is an explicit estimate, not a citation, and the entire recoil-force-coupling conclusion is only as good as that number.
3. **Whether the hierarchical clustering scheme in Section 2.1 actually holds at N~3,100** — this document reasons through why it should, but "should" is not "does"; the CCD milestone (N=24-32) is a first data point, not proof, and a second-generation demo bridging CCD's N~30 to the full N~3,100 is a real, currently-unaddressed step.
4. **Whether closing a control loop against a moving, noisy reference (rather than CHARA's fixed rail) introduces stability issues a rigid-reference loop never sees** — two coupled noisy control loops chasing each other is a genuinely different stability analysis than one noisy loop chasing a fixed target, and I did not find (or attempt) a stability proof for the coupled case here.
5. **Direct measurement of the phase-dither/recoil-force self-coupling flagged in Section 1.3** — currently a first-principles argument with no experimental data anywhere, because no existing CBC system has ever been mounted on a force-sensitive platform to check it.
6. **Whether the assumed 200-2,000 kg element mass range is realistic** once the optics team's per-element power-generation and thermal-radiator mass is actually worked out — this number is load-bearing for every disturbance-magnitude calculation in Section 1 and is currently an explicit placeholder, same as it was in space-structures.md.
