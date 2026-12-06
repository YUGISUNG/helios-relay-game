# Testing Plan

## Power Tests (`tests/test_power.py`)

- Helios raw solar and monotonic chain.  
- Aphrodite capture chain and max receive cap.  
- Gaia orbit delivery formula.  
- Ground delivery product.  
- Full chain from loaded config.

## Orbit Tests (`tests/test_orbit.py`)

- Angular speed for representative period.  
- (Future) position update, modulo 360, separation, link eligibility.

## HPRP Tests (Milestone 4)

- Pass all gates vs fail identity, geometry, thermal, emergency channel.

## Routing Tests (Milestone 5)

- Best route selected; unsafe ignored; empty when all invalid; score sensitivity to thermal factor.

## Simulation Tests (Milestone 6+)

- Init, one step, full run, output files exist, event log non-empty.

## Running

```bash
pytest
```

Skipped tests document upcoming milestones.
