# Helios Power Routing Protocol (HPRP) — Concept

## Intent

HPRP is a **conceptual** control-plane protocol for authorizing power beams between nodes. In later milestones it will gate simulation steps so that **no power flow is credited** unless required checks pass.

## Planned Gate Categories (Milestone 4)

1. **Identity** — node authenticated / known state.
2. **Route** — requested path allowed by policy.
3. **Geometry** — angular separation and link rules satisfied.
4. **Receiver readiness** — target can accept power.
5. **Thermal** — margins not in blocking state.
6. **Emergency channel** — watchdog / safe mode path available.

## Messages (Future)

Examples: route request, route grant, thermal warn, emergency shutdown, handoff notify.

## Milestone 1 Status

**Not implemented.** Static power chain ignores HPRP; documentation preserves the safety-first intent for dynamic phases.
