# Concept of Operations (ConOps) — High Level

## Operational Idea (Conceptual)

1. **Helios-1 class collectors** in heliocentric orbits near the Mercury region collect high solar flux, convert to electrical power, and transmit via **laser power transfer** toward the Venus-region relay plane.

2. **Aphrodite-1 class relays** receive, condition, buffer, and retransmit laser power toward **Earth-region** receivers.

3. **Gaia-1 class receivers** convert received laser power to usable orbit bus power and may drive **microwave** downlink toward controlled **rectenna** sites.

4. **Helios Power Routing Protocol (HPRP)** (future) coordinates identity, route approval, geometry checks, receiver readiness, thermal limits, and emergency shutdown.

## Safety-Conscious ConOps Principles

- No beam authorization without successful HPRP checks (simulation phase).
- Thermal and geometry constraints gate links before power is credited.
- Emergency shutdown paths must supersede normal routing (to be implemented in later milestones).

## Current Simulation ConOps (Milestone 1)

A **static** snapshot computes one conceptual chain with no time evolution, no routing, and no faults. This establishes baseline power budgets before adding orbital motion and protocols.
