# Simulation Design

## Time Discretization (Future Dynamic Runs)

- **Δt** = 1 simulated hour  
- **Duration** = 30 simulated days → **720** steps

## Orbit Update (Placeholder)

`angle(t) = initial_angle + (360° / period_days / 24h) × elapsed_hours` (mod 360°).

## Angular Separation

Smallest great-circle-style difference on the circle: e.g. 350° vs 10° → 20°.

## Link Eligibility (v0.1 Placeholder)

- Mercury-region → Venus-region link if separation ≤ `max_link_angle_deg` (default 45°).  
- Venus-region → Earth-region under the same rule.

**Note:** This is a **placeholder** for coplanar toy geometry, not a real interplanetary visibility model.

## Route stickiness

To avoid changing the active Helios–Aphrodite–Gaia triple every hour when many candidates are nearly equivalent, the time loop may **keep the incumbent route** while it remains HPRP-valid and its delivered orbit power stays within a configured fraction of the global best. See `routing.stickiness_factor` and `routing.stickiness_min_orbit_power_fraction` in `baseline_config.json`.

## Power

Deterministic products from `baseline_config.json` (Milestone 1 static chain; later per-step flow).

## Thermal States (Planned)

Green, Yellow, Orange, Red, Black — margins adjust with activity and idle recovery; Orange drives handoff prep; Red blocks; Black forces safe mode.

## Event Log Fields (Target)

`timestamp_step`, `sim_day`, `sim_hour`, `event_type`, `route_id`, node ids, `message`, `severity`.

## Power Results Fields (Target)

`timestamp_step`, `sim_day`, `sim_hour`, `active_route_id`, node ids, `orbit_power_kw`, `ground_power_kw`, `route_score`.
