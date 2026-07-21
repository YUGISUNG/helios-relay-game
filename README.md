# Helios Relay Simulator

## Overview

Helios Relay Simulator is a browser-based conceptual simulation prototype for modeling space-based solar power relay networks, including solar collection, relay transfer, energy losses, orbital receiving, and ground delivery.

This repository contains **Helios Relay Simulator v0.1 - Investor Proof Demo**. The current demo turns a future-facing power relay concept into a visible, repeatable browser prototype that an investor, researcher, or collaborator can inspect without specialized tooling.

## Problem

Space-based power relay concepts are difficult to evaluate from diagrams alone. A useful early prototype needs to show the system chain, reveal loss points, and make scenario assumptions explicit before any deeper research or optimization layer is built.

## Solution

Helios provides a static visual simulator that walks through a relay network from solar capture to usable terrestrial electricity. The demo combines a guided mission sequence, live telemetry, an animated energy-flow view, and documented scenario files so the concept can be discussed as a simulation product rather than only as a browser game.

## Current Prototype

The v0.1 prototype preserves the interactive Helios relay experience:

- A five-zone route from Sun to Ground Rectenna
- A guided mission sequence for collector deployment, array angle, thermal margin, relay authorization, pointing, Earth routing, microwave conversion, rectenna activation, delivery, and efficiency review
- An animated canvas view with relay beams, spacecraft, loss markers, telemetry, and a final loss report
- Static-browser delivery through `index.html`, `styles.css`, and `game.js`
- Simulation-only scenario data and investor-facing documentation for repeatable demos

![Helios Relay Simulator mission overview](./assets/helios-relay-01-overview.png)

![Helios Relay Simulator efficiency review](./assets/helios-relay-03-efficiency-review.png)

## How the Simulation Works

1. The simulator establishes a solar collection source near Mercury's orbital region.
2. The player aligns the collector and confirms a simplified thermal operating margin.
3. The relay chain transfers energy toward a Venus-zone relay and checks pointing quality.
4. An Earth-orbit receiver accepts routed power and prepares a downlink stage.
5. A conceptual microwave conversion and rectenna stage turns the relay flow into ground-side electricity.
6. The final review compares simplified stage losses against delivered output and end-to-end efficiency.

## Baseline Scenario

The baseline investor demo is documented in [`simulations/baseline-scenario.json`](./simulations/baseline-scenario.json). It models a single conceptual relay chain across these zones:

- Sun
- Mercury Zone
- Venus Zone
- Earth Orbit
- Ground Rectenna

The failure comparison in [`simulations/failure-scenario.json`](./simulations/failure-scenario.json) shows how a degraded relay-pointing condition can reduce received and usable power inside a simulation-only scenario.

## Current Demo Metrics

The simulator loads its loss model directly from [`simulations/baseline-scenario.json`](./simulations/baseline-scenario.json) at runtime, so the numbers below can never silently drift from what the live demo computes. A worked example at the demo's minimum control thresholds:

| Metric | Value |
| --- | ---: |
| Solar capture | 1,800 MW |
| Delivered output | ~77 µW |
| End-to-end efficiency | ~4×10⁻¹²% |
| Beam integrity | ~0.0000389% |

That is not a typo. Hardening the loss model for Phase 1 added two explicit **beam divergence** stages (diffraction-limited spreading over the Mercury-to-Venus and Venus-to-Earth interplanetary hops) computed from real optics physics rather than flat placeholder percentages. Each hop independently loses on the order of 99.99996% of what enters it, and the two compound — the relay chain delivers a literally unmeasurable fraction of the original captured power. This is the headline Phase 1 finding: a two-hop interplanetary optical relay at near-term aperture sizes does not close, full stop, not a rounding error to tune away. See [`docs/technical-concept.md`](./docs/technical-concept.md) for the derivation and why every real space power-beaming program (Caltech SSPP, JAXA, ESA Solaris) instead beams from Earth orbit to the ground.

Current baseline loss categories, each tagged `grounded` (derived from physics) or `illustrative` (placeholder, not yet derived from a cited design):

| Loss category | Basis |
| --- | --- |
| Collection gap | illustrative |
| Thermal rejection | illustrative |
| Mercury laser conversion | illustrative |
| Beam divergence (Mercury→Venus hop) | **grounded** |
| Relay pointing | illustrative |
| Beam divergence (Venus→Earth hop) | **grounded** |
| Microwave conversion | illustrative |
| Rectenna | illustrative |
| Grid handoff | illustrative |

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
