# Technical Concept

## Purpose

Helios Relay Simulator is a conceptual modeling prototype for communicating the flow of solar energy through a relay network. The current implementation favors visible system stages, simplified losses, and repeatable scenario data over real-world hardware fidelity.

## System Zones

- Sun
- Mercury Zone
- Venus Zone
- Earth Orbit
- Ground Rectenna

## Energy Flow

1. Solar energy is captured by a collector operating in a Mercury-zone demonstration lane.
2. The simulator applies collection and thermal losses before an outbound relay transfer stage.
3. A Venus-zone relay models transfer continuity and pointing quality.
4. An Earth-orbit receiver models routed arrival power before atmospheric downlink conversion.
5. A ground rectenna and grid handoff stage model the final usable-output result.

## Baseline Assumptions

- Values are simplified conceptual simulation values.
- The baseline uses one relay chain with stage losses shown explicitly.
- Beam integrity is presented as a demo metric, not an operational beam-control specification.
- Earth delivery is modeled as a final microwave conversion and rectenna/grid stage.
- Scenario data exists to support repeatable visual demonstration and documentation.

## Current Simulation Metrics

| Metric | Value |
| --- | ---: |
| Solar capture | 1,602 MW |
| Earth-orbit received | 1,137 MW |
| Usable output | 913 MW |
| End-to-end efficiency | 51% |
| Beam integrity | 91% |

## Loss Model

| Loss category | Loss |
| --- | ---: |
| Collection gap | 198 MW |
| Thermal rejection | 112 MW |
| Mercury laser | 134 MW |
| Relay pointing | 120 MW |
| Earth transfer | 99 MW |
| Microwave conversion | 45 MW |
| Rectenna/grid | 178 MW |

The current loss model is intentionally legible. It separates the relay chain into named stages so future simulator versions can add scenario controls, sensitivity analysis, and optimization without hiding assumptions.

## Limitations

- The prototype is not a hardware design model.
- The simulator does not validate orbital mechanics, thermal systems, atmospheric propagation, beam-control systems, or grid interconnection.
- Metrics are scenario values for demonstration and comparison, not deployment predictions.
- The current browser experience focuses on one guided route and a small number of interactive controls.

## Future Technical Improvements

- Scenario loading and side-by-side comparison
- Assumption versioning and structured report generation
- Sensitivity analysis for loss stages and received-power outcomes
- Optimization experiments across relay-chain parameters
- Research review hooks for documented model validation boundaries
