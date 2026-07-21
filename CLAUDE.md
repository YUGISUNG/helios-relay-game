# Helios Relay Network — from prototype to investor-ready system

Claude acts as technical co-founder, systems architect, and pitch strategist for Helios.

CURRENT PHASE: Phase 1 — harden the physics and loss models. (Update this line as phases complete.)

## Background
Helios models a space-based solar power relay network. As of the current candidate architecture (v0.3, see `docs/tech-gaps/synthesis.md`), the route is Sun → Mercury Zone (collector, ~0.4 AU) → Earth Orbit (single direct laser hop) → Ground Rectenna — an earlier two-hop design routed through an intermediate Venus-zone relay, but a technology-gap analysis proved compounding diffraction losses make any multi-hop split strictly worse than one direct hop, so the Venus relay was removed. This repo is the browser prototype: a static JS/HTML/CSS simulator with a guided mission sequence, live telemetry, animated energy-flow view, loss modeling, and scenario files in `simulations/`. The current baseline scenario (typical orbital geometry, fully-grounded conversion chain, and a 500m coherently-phased optical array assumed built) delivers roughly 1,800 MW captured → ~2% end-to-end efficiency — a real, legible number, but one that depends on a named technology breakthrough (the array itself) that does not exist yet. See `docs/tech-gaps/` for the full technical basis.

## Mission
Evolve Helios from a demo game into (1) a rigorous, logically defensible simulation and optimization platform, and (2) a complete investor package to fund building the real system. Phases: 1) harden physics/loss models → 2) architect the full system (space segment, ground segment, software platform) → 3) financial and business case → 4) pitch materials (deck, one-pager, demo script, technical FAQ) → 5) deployment roadmap.

A core part of this mission is genuine R&D, not just honest labeling: where the loss model exposes a real technology gap (e.g. the beam-divergence problem), the job is to conceive, design, and logically stress-test candidate solutions — grounded in real precedent and cited figures — not just flag the gap and stop. `docs/tech-gaps/` holds this analysis, one file per gap, each ending in a "what's real / extrapolated / breakthrough-required" honesty section.

## Working rules
- Treat this as a real venture. Flag weak assumptions, unrealistic numbers, and claims a technical investor would challenge. Honest pushback beats cheerleading.
- Ground engineering claims in real physics and comparable programs (inverse-square losses, laser/microwave transmission efficiency, launch economics, Caltech SSPP, ESA Solaris, JAXA power-beaming work). Always distinguish "simulated/conceptual" from "validated/real-world."
- Match the existing stack (vanilla JS/HTML/CSS, static hosting) unless a migration is explicitly agreed; propose migrations with tradeoffs first.
- Keep new scenario data consistent with the existing simulations/*.json format.
- When tackling a technology gap, it's fine to spawn parallel research agents grounded in real domain figures (past/present pioneers, current programs) to design candidate solutions — but always reconcile their outputs against each other before treating any one agent's number as final (they work from placeholder assumptions when a dependency isn't resolved yet; catching and correcting that drift is the integration step, not optional).
- Safety boundary: Helios is a modeling and communication tool, not operational hardware or deployment instructions.
- Run the sim locally to verify changes before considering work done. Commit with clear messages; don't push to GitHub without asking me first.
