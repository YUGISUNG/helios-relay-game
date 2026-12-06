> Historical presentation retained with the recovered calculator. Figures and technical assertions are not current validated results. Use the root README and generated reports for the current release.

# Speaker notes — Helios Relay Network (PhD-style defense)

Use with `helios_relay_phd_defense.md` (Marp). Speak in complete sentences; pace roughly **45–60 minutes** if expanded; **25–30 minutes** if condensed. Tone: precise, modest about claims, strong on methodology and limitations.

---

## Producing a narrated video file

1. **Install Marp for VS Code** (or Marp CLI). Open `helios_relay_phd_defense.md` → export **PDF** or **HTML**.
2. **Regenerate figures** after any new simulation: `python main.py` then `python presentation/generate_figure_assets.py` (requires **matplotlib** and **pandas**: `pip install matplotlib pandas`).
3. **Record**:
   - **PowerPoint / Keynote:** Import PDF pages as images or use “Insert slides from outline” if you convert to PPTX.
   - **OBS Studio:** Capture the Marp **presentation mode** or exported HTML fullscreen; record system audio + microphone.
   - **Voiceover on PDF:** tools such as Adobe Acrobat, or record narration in **DaVinci Resolve** / **Audacity** and mux with exported slides.

This repository delivers **content + figures + animation**; the final **MP4** is created on your machine with the recorder/editor you prefer.

---

## Slide 1 — Title

Open by stating the artifact: a **virtual**, **deterministic** engineering simulation with a full **documentation corpus** and **automated test suite**. Emphasize that “Helios,” “Aphrodite,” and “Gaia” are **nomenclature** for subsystem classes, not mission commitments. State the central research question: how much structure must we specify—orbits, protocols, failures—to obtain **interpretable** time series of delivered power and control events?

---

## Slide 2 — Agenda

Walk the listener through the arc: motivation → formal models → safety layer → implementation → results → limitations. Mention that you will return to **epistemic humility** at the end so that claims are not over-read from a toy model.

---

## Slide 3 — Scientific motivation

Frame SBSP historically: baseload interest vs. launch economics. Position this work as **exploratory systems analysis** rather than a proposal to build hardware. The value proposition is **traceable assumptions** and **reproducible computation** suitable for teaching, agent-assisted design, or precursor studies—not a PDR package.

---

## Slide 4 — Kardashev framing

Use Kardashev as a **narrative scaffold** only. The relay is a **stepping stone** hypothesis: concentrate collection where solar flux is high, relay through an intermediate region, terminate at Earth orbit or ground. Immediately qualify: **no** claim of optimality vs. direct Earth orbit collection or microwave from MEO/GEO.

---

## Slide 5 — Architecture figure

Walk left-to-right: exogenous sun, inner collectors, relay lane, Earth-region receivers, optional ground site. Stress **laser** vs **microwave** segmentation as a modeling choice that separates orbital legs from terrestrial safety concerns in the protocol layer.

---

## Slide 6 — Constellation table

Numbers are **configuration**, not optimization output. The 720-step horizon is standard for a monthly operations vignette. Mention that Cartesian route growth is **432** routes—small enough for exhaustive evaluation per timestep, which supports **transparent** routing research.

---

## Slide 7 — Static power equations

Derive verbally: intensity times area gives raw thermal/solar power in kW scale; efficiencies multiply as a **Markov-like** loss chain. Note **capping** at Aphrodite and Gaia as piecewise linear constraints—important for realism in later parametric studies.

---

## Slide 8 — Orbit equations

Explain modulo arithmetic and **minor arc** separation. This is the weakest scientific layer—**documented placeholder**—but it is **deterministic** and **tested**, which preserves integrity of the software experiment.

---

## Slide 9 — Polar snapshot step 0

Interpret the annuli as **abstraction** for three populations. Avoid implying physical co-orbiting shells; it is a **visualization** of angular degrees of freedom used by link eligibility.

---

## Slide 10 — Polar snapshot step 360

Contrast phasing: geometry quality will modulate which triples are competitive. Bridge to **why** time-averaged delivered power differs from the nominal static chain.

---

## Slide 11 — Enumeration and scoring

Define the score as a **heuristic scalarization**: expected power proxy times thermal factor (and reliability knob). This is **not** a Nash equilibrium or optimal control solution—disclose that clearly in Q&A.

---

## Slide 12 — Stickiness

Motivate hysteresis: without stickiness, discrete-time best-response can chatter when scores are close. Relate to engineering practice: handover margins. Cite parameters from `baseline_config.json`.

---

## Slide 13 — HPRP gates

This is the **safety-first** core of the thesis narrative: **no power credit without conjunction of predicates**. Walk each gate in one sentence. If asked for formal methods, answer: current implementation is **executable specification**; future work could model temporal logic.

---

## Slide 14 — Thermal

Explain margins as **abstracted** thermal budgets, not temperature fields. Drains and recovery create **slow state dynamics** coupled to routing—enough to exercise handoff logic without CFD.

---

## Slide 15 — Failures

Stress **deterministic schedule** for scientific reproducibility. Counterfactual runs support “what if” studies for comm loss vs. thermal emergencies.

---

## Slide 16 — Simulation loop

Read the loop as a **discrete-time hybrid-ish** system: mostly continuous-in-angle updates with **logical** guards (HPRP). Complexity statement: constant route cardinality → predictable runtime.

---

## Slide 17 — Implementation map

Point to modularity: each concern is testable in isolation—good software engineering aligned with **Popperian** falsifiability at component level.

---

## Slide 18 — Power time series figure

Describe qualitative behavior: smooth undulation implies geometry-dominated scaling on the active route; absence of high-frequency noise reflects determinism and lack of stochastic channels.

---

## Slide 19 — Route score figure

Correlate visually with power where thermal factor is near unity; divergences indicate thermal stress periods (if faults added).

---

## Slide 20 — Energy bars

Interpret integrated kWh as **first integrals** of piecewise-smooth power trajectories. Compare mentally to average power times duration consistency check.

---

## Slide 21 — Static vs dynamic numbers

Read the numbers from your latest `summary_report.txt`. Explain **gap** between ~11.7 kW nominal and ~8.3 kW average as **geometry scaling** and protocol effects—not “loss” in a physical sense alone.

---

## Slide 22 — Validation

Cite `pytest` as **regression oracle** for refactors. Determinism supports **exact replay** for debugging—a PhD-level software engineering point.

---

## Slide 23 — Limitations

Spend time here; committee respect grows when limitations are **sharp**. List what would break first if someone misused the model for real mission design.

---

## Slide 24 — Ethics

Reiterate repository boundary: conceptual simulation, no weaponization pathway, no build instructions. This is **normative positioning**, not boilerplate.

---

## Slide 25 — Future work

Prioritize one **deep** path (e.g., ephemeris geometry) and one **formal** path (HPRP semantics). Mention dashboard as optional science communication layer.

---

## Slide 26 — GIF

Explain that the GIF is **B-roll** for video—shows cumulative curve growth; useful for social/teaser cuts.

---

## Slide 27 — References

Position the **corpus** as co-equal deliverable with code: future agents or students can extend the system without reverse-engineering intent.

---

## Slide 28 — Thank you / Q&A

Invite questions on: (1) replacing geometry, (2) interpreting scores, (3) scaling constellation, (4) adding stochasticity without breaking tests.

---

### Anticipated Q&A (short answers)

- **Why not use STK / GMAT?** Scope choice: emphasize accessibility and deterministic unit tests over ephemeris fidelity in v0.1.  
- **Is HPRP secure?** No—it is not cryptography; “authentication” is a boolean flag in simulation.  
- **Can this size a real constellation?** No—efficiencies and losses are placeholders; use for **comparative** studies only.  
- **Runtime?** Full 720-step run is sub-second to a few seconds on typical laptops—suitable for nested optimization outer loops later.
