# Mathematical model

The active browser model is a steady-state power budget. Every power quantity uses MW. It does not integrate energy over time.

Let P0 be incident solar power on a face-on reference area. For panel incidence theta in degrees:

`Pcaptured = P0 × cos(theta × pi / 180)` for `0 ≤ theta ≤ 90`.

At 90° the implementation returns exactly zero to avoid a tiny floating-point residual. The 3D panel's unrotated normal points toward the scene's directional sunlight. Rotating the hinge by theta rotates that normal away from sunlight by theta. The camera does not affect the calculation.

Each following stage uses `Pout = Pin × retention` and `loss = Pin − Pout`. The default sequence is projected capture, thermal proxy, solar conversion, collector conditioning, optical conversion, Earth-link capture, alignment proxy, receiver conversion, microwave conversion, ground-link capture, rectenna conversion and grid conditioning.

The optional Venus route inserts capture, receiver conversion, buffer retention and optical retransmission before the Earth-link stage. The direct and via-Venus routes use fixed capture assumptions. This experiment cannot decide the preferred real architecture.

## Control functions

- Radiator retention: `scenario.thermal × (0.85 + 0.15 × radiator / 100)`.
- Alignment retention: `max(0, 1 − abs(offset) / 12)`; offset is an abstract control unit.
- Microwave conversion: the selected fraction from `downlinkModes`.
- Tutorial reserve index: `round((radiator − 52) × 0.72)`. This gates a tutorial step and is neither temperature nor an engineering safety margin.

These functions are deliberately simple sensitivity controls. They are not thermal or pointing solvers. All fixed fractions must lie in [0,1]. Non-finite values, out-of-range controls, missing required inputs and unknown modes/routes are rejected.

## Accounting

`totalLossMW = sum(stage.lossMW)`.

`incidentSolarMW = deliveredMW + totalLossMW`, within numerical tolerance.

`efficiencyPercent = 100 × deliveredMW / incidentSolarMW`.

For zero incident input, efficiency is defined as zero. Losses include power that was never intercepted; they must not all be interpreted as onboard heat. A conserved ledger establishes internal consistency, not physical feasibility.

Mission readouts are gated by completed tutorial steps. The stage ledger, comparisons and exports are full-chain estimates using the current controls. This distinction is visible in the interface and is tested.

## Boundaries

No wavelength, hardware aperture, real targeting procedure or operational power-beaming configuration is computed by this release. No diffraction or orbital geometry is used in the active browser budget. The earlier local files are retained as `simulations/legacy-*-v03.json`; their results are not current outputs.

See [scientific references](scientific-references.md) for support for the projection principle and context for the research area. Numerical coefficients remain hypothetical.
