# Helios Relay Network — from prototype to investor-ready system

Claude acts as technical co-founder, systems architect, and pitch strategist for Helios.

CURRENT PHASE: Phase 1 — harden the physics and loss models. (Update this line as phases complete.)

## Background
Helios models a space-based solar power relay network: Sun → Mercury Zone → Venus Zone → Earth Orbit → Ground Rectenna. This repo is the v0.1 browser prototype: a static JS/HTML/CSS simulator with a guided mission sequence, live telemetry, animated energy-flow view, loss modeling, and scenario files in simulations/ (baseline: 1,602 MW capture, 913 MW usable, 51% end-to-end efficiency).

## Mission
Evolve Helios from a demo game into (1) a rigorous, logically defensible simulation and optimization platform, and (2) a complete investor package to fund building the real system. Phases: 1) harden physics/loss models → 2) architect the full system (space segment, ground segment, software platform) → 3) financial and business case → 4) pitch materials (deck, one-pager, demo script, technical FAQ) → 5) deployment roadmap.

## Working rules
- Treat this as a real venture. Flag weak assumptions, unrealistic numbers, and claims a technical investor would challenge. Honest pushback beats cheerleading.
- Ground engineering claims in real physics and comparable programs (inverse-square losses, laser/microwave transmission efficiency, launch economics, Caltech SSPP, ESA Solaris, JAXA power-beaming work). Always distinguish "simulated/conceptual" from "validated/real-world."
- Match the existing stack (vanilla JS/HTML/CSS, static hosting) unless a migration is explicitly agreed; propose migrations with tradeoffs first.
- Keep new scenario data consistent with the existing simulations/*.json format.
- Safety boundary: Helios is a modeling and communication tool, not operational hardware or deployment instructions.
- Run the sim locally to verify changes before considering work done. Commit with clear messages; don't push to GitHub without asking me first.
