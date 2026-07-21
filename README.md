# Helios Relay Simulator

## Overview

Helios Relay Simulator is a browser-based conceptual simulation prototype for modeling space-based solar power relay networks, including solar collection, relay transfer, energy losses, orbital receiving, and ground delivery.

This repository contains **Helios Relay Simulator v0.1 - Investor Proof Demo**. The current demo turns a future-facing power relay concept into a visible, repeatable browser prototype that an investor, researcher, or collaborator can inspect without specialized tooling.

## Problem

Space-based power relay concepts are difficult to evaluate from diagrams alone. A useful early prototype needs to show the system chain, reveal loss points, and make scenario assumptions explicit before any deeper research or optimization layer is built.

## Solution

Helios provides a static visual simulator that walks through a relay network from solar capture to usable terrestrial electricity. The demo combines a guided mission sequence, live telemetry, an animated energy-flow view, and documented scenario files so the concept can be discussed as a simulation product rather than only as a browser game.

## Current Prototype

The prototype preserves the interactive Helios relay experience, now modeling a single-hop candidate architecture (v0.3) rather than the original two-hop design:

- A four-zone route from Sun to Ground Rectenna (Sun → Mercury Zone → Earth Orbit → Ground Rectenna)
- A guided mission sequence for collector deployment, array angle, thermal margin, direct laser transmission, Earth-orbit receiver acquisition, microwave conversion, rectenna activation, delivery, and efficiency review
- An animated canvas view with the relay beam, spacecraft, loss markers, telemetry, and a final loss report
- Static-browser delivery through `index.html`, `styles.css`, and `game.js`
- Simulation-only scenario data and investor-facing documentation for repeatable demos

![Helios Relay Simulator mission overview](./assets/helios-relay-01-overview.png)

![Helios Relay Simulator efficiency review](./assets/helios-relay-03-efficiency-review.png)

## How the Simulation Works

1. The simulator establishes a solar collection source near Mercury's orbital region.
2. The player aligns the collector and confirms a simplified thermal operating margin.
3. The collector converts sunlight to electricity, electricity to a laser beam, and transmits it in a single direct hop across interplanetary space to an Earth-orbit receiver.
4. The Earth-orbit receiver confirms acquisition/pointing and prepares a downlink stage.
5. A conceptual microwave conversion and rectenna stage turns the relay flow into ground-side electricity.
6. The final review compares simplified stage losses against delivered output and end-to-end efficiency.

## Baseline Scenario

The baseline investor demo is documented in [`simulations/baseline-scenario.json`](./simulations/baseline-scenario.json). It models a single-hop relay chain across these zones:

- Sun
- Mercury Zone
- Earth Orbit
- Ground Rectenna

An earlier version routed through an intermediate Venus-zone relay (two laser hops); a technology-gap analysis ([`docs/tech-gaps/orbital-architecture.md`](./docs/tech-gaps/orbital-architecture.md)) proved compounding diffraction losses make any multi-hop split strictly worse than one direct hop, so the Venus relay was removed. See [`docs/tech-gaps/synthesis.md`](./docs/tech-gaps/synthesis.md) for the full reasoning.

The comparison in [`simulations/failure-scenario.json`](./simulations/failure-scenario.json) shows the same architecture at worst-case (rather than typical) orbital geometry — a real, recurring effect of the collector's synodic cycle, not a fictional failure mode.

## Current Demo Metrics

The simulator loads its loss model directly from [`simulations/baseline-scenario.json`](./simulations/baseline-scenario.json) at runtime, so the numbers below can never silently drift from what the live demo computes. A worked example at the demo's minimum control thresholds:

| Metric | Value |
| --- | ---: |
| Solar capture | 1,800 MW |
| Delivered output | ~33 MW |
| End-to-end efficiency | ~1.9% |
| Beam integrity | ~34% |

This is a dramatically different result from the earlier two-hop model (which delivered ~77 microwatts, ~4×10⁻¹²% efficiency — see git history). A four-discipline technology-gap analysis ([`docs/tech-gaps/`](./docs/tech-gaps/)) found that cutting to a single hop and building a genuinely large (500m) coherently-phased optical array closes the link to a meaningful, non-trivial efficiency — **if that array is actually built**, which is a real technology breakthrough, not yet demonstrated at anywhere near this scale. The loss model also now grounds the conversion-chain stages (solar-to-electric, laser conversion, rectenna, grid handoff) in cited real hardware figures instead of illustrative placeholders. See [`docs/tech-gaps/synthesis.md`](./docs/tech-gaps/synthesis.md) for what's real, extrapolated, and breakthrough-required.

Current baseline loss categories, each tagged `grounded` (derived from physics/cited hardware) or `illustrative` (placeholder, not yet derived from a cited design):

| Loss category | Basis |
| --- | --- |
| Collection gap | illustrative |
| Thermal rejection | illustrative |
| Solar-to-electric (PV) | **grounded** |
| Electrical-to-laser conversion | **grounded** |
| Beam divergence (Mercury→Earth direct hop) | **grounded** |
| Earth-orbit receiver pointing | illustrative |
| Microwave conversion | **grounded** |
| Rectenna | **grounded** |
| Grid handoff | **grounded** |

## Safety Boundary

Helios Relay Simulator is educational and conceptual. It is not real-world engineering guidance and does not provide deployment procedures, hardware construction instructions, or operational guidance for real power-beaming systems. See [`docs/safety-policy.md`](./docs/safety-policy.md) for the project boundary.

## Roadmap

The roadmap progresses from investor proof demo to scenario comparison, report generation, optimization, and research-prototype work. See [`docs/roadmap.md`](./docs/roadmap.md) for the current milestone framing.

## Investor / Research Potential

Helios is positioned around the simulation and optimization layer for future space-based power relay networks. The current browser prototype can support concept reviews, early scenario communication, research conversations, and evidence-driven iteration on what a more rigorous modeling product should expose next.

## Local Setup

The prototype loads its scenario configuration via `fetch`, so it must be served over HTTP rather than opened directly as a `file://` URL (browsers block local-file fetches). Run a basic local static server from this folder:

```bash
python -m http.server 8000
```

Then visit:

```text
http://localhost:8000
```

## License

MIT License. See [`LICENSE`](./LICENSE).
