# Mathematical model

The mission and its exports use a steady-state power budget. Orbit playback samples the same budget over time. The steady-state ledger and playback cursor show instantaneous power. The route comparison integrates power over the selected dates and reports energy in megawatt-hours (MWh).

The collector area is the surface presented to the Sun at zero tilt. An existing scenario supplies a reference input in MW. The simulator divides that by the solar power per square metre at Mercury’s reference distance to recover its initial area. A user-entered area replaces that reference for the calculation.

At Earth’s reference distance we use 1,361 W/m². At Mercury’s reference distance of 0.38709927 AU the model uses 1,361 ÷ 0.38709927², or about 9,083 W/m². An area of about 198,180 m² facing the Sun therefore intercepts 1,800 MW at Mercury. This calculation provides no measurement of active cell coverage, deployed footprint, mass, or operating temperature. The Earth comparison applies the same tilt, thermal retention and conversion assumptions to the same area. Its result describes collection and onboard generation at Earth’s reference distance. The interplanetary mission still starts at Mercury. [NASA solar irradiance measurements](https://earth.gsfc.nasa.gov/climate/projects/solar-irradiance/science)

Let P0 be incident solar power on a face-on reference area. For panel incidence theta in degrees:

`Pcaptured = P0 × cos(theta × pi / 180)` for `0 ≤ theta ≤ 90`.

At 90° the implementation returns exactly zero to avoid a tiny floating-point residual. The 3D panel's unrotated normal points toward the scene's directional sunlight. Rotating the hinge by theta rotates that normal away from sunlight by theta. The camera does not affect the calculation.

Each following stage uses `Pout = Pin × retention` and `loss = Pin − Pout`. The default sequence is projected capture, thermal proxy, solar conversion, collector conditioning, optical conversion, Earth-link capture, alignment proxy, receiver conversion, microwave conversion, ground-link capture, rectenna conversion and grid conditioning.

The optional Venus route inserts capture, receiver conversion, buffer retention and optical retransmission before the Earth-link stage. Both routes apply the chosen final-link capture fraction. The comparison holds that fraction constant between routes. The Venus leg has its own additional losses. This experiment cannot decide the preferred real architecture.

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

## Orbit playback

For a selected date, the sunlight multiplier is `(0.38709927 / r)²`, where `r` is Mercury’s distance from the Sun in astronomical units. With all hops open, each stage multiplies its input by a fraction, so multiplying every output by the same sunlight factor gives the same answer as running the budget with that change to the incident power. The comparison with scenario defaults uses the same route and date on both sides. Each open hop uses the scenario’s capture fraction. When the Sun blocks a hop in the three-dimensional planetary geometry, the outgoing transmission from that station and all downstream powers become zero for that instant. The station table checks the selected instant. The chart samples sunlight daily. The outage search checks each hop hourly and refines close approaches between samples. The period comparison integrates the daily sunlight curve over the times when the selected route is clear. Each route uses the same start, end and collector inputs. [Orbit sources and assumptions](orbit-playback.md)

## Boundaries

No wavelength, hardware aperture, real targeting procedure or operational power-beaming configuration is computed by this release. The steady-state ledger assumes open links. Orbit playback accounts for the solar disk blocking an interplanetary hop. Every open link keeps the scenario’s capture fraction. The earlier local files are retained as `simulations/legacy-*-v03.json`; their results are not current outputs.

See [scientific references](scientific-references.md) for support for the projection principle and context for the research area. Numerical coefficients remain hypothetical.
