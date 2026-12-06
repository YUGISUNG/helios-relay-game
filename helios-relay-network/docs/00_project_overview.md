# Project Overview — Helios Relay Network

## Purpose

The **Helios Relay Network** is a **conceptual, virtual** model of a modular interplanetary solar power relay: collectors in the Mercury orbital region, relays in the Venus orbital region, receivers near Earth, and optional microwave delivery to ground rectenna sites.

This repository is **not** a blueprint for building flight hardware or high-power weapons. It is a **professional conceptual engineering simulation** using simplified physics and documented assumptions.

## Conceptual Flow

```text
Sun → Helios collectors (laser) → Aphrodite relays (laser) → Gaia receivers
     → optional microwave → ground rectenna → grid
```

## Pilot Simulation Target

- **Primary (virtual):** deliver on the order of **1 MW usable electrical power** at Earth orbit in the pilot-scale scenario (see `config/baseline_config.json`).

## Status

**Pre-Phase A — virtual concept development.** Milestone 1 delivers a static end-to-end power chain calculator; time-stepped orbit, HPRP, routing, and failure modeling are planned in later milestones (see `08_development_plan.md`).

## Philosophy

Use language that reflects uncertainty: *conceptual*, *first-pass*, *placeholder model*, *future refinement*. Avoid claiming the model is deployment-ready or physically exact.
