# Sample Output Report

## Scenario

- Scenario name: **Baseline Relay Chain**
- Version: `0.1`
- Scope: Conceptual investor proof demo for Helios Relay Simulator.

## Executive Summary

The baseline scenario demonstrates a simplified solar power relay chain that begins with 1,602 MW of captured solar energy, reports 1,137 MW received in Earth orbit, and ends with 913 MW of usable output after named stage losses. The scenario is designed to make the relay sequence and its loss drivers visible for review, not to predict real deployment performance.

## Key Metrics

| Metric | Value |
| --- | ---: |
| Solar capture | 1,602 MW |
| Earth-orbit received | 1,137 MW |
| Usable output | 913 MW |
| End-to-end efficiency | 51% |
| Beam integrity | 91% |

## Loss Breakdown

| Loss category | Loss |
| --- | ---: |
| Collection gap | 198 MW |
| Thermal rejection | 112 MW |
| Mercury laser | 134 MW |
| Relay pointing | 120 MW |
| Earth transfer | 99 MW |
| Microwave conversion | 45 MW |
| Rectenna/grid | 178 MW |

## Interpretation

The sample result shows why a relay-network simulator should expose losses by stage. Collection, transfer, conversion, and ground delivery all influence final output, so the value of the simulator is not only the delivered number but also the ability to compare where scenario conditions change the chain.

## Safety Notice

This report is a simulation-only demonstration artifact. It is not real-world engineering guidance, hardware guidance, targeting guidance, or deployment guidance for lasers, microwave systems, or power-beaming infrastructure.
