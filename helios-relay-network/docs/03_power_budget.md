# Power Budget — First-Pass Model

## Baseline Chain

Power flows sequentially through efficiency products in `config/baseline_config.json`. This is **illustrative**, not a certified link budget.

### Helios (Mercury-region intensity)

- **Raw solar (kW)** ≈ `(solar_intensity_W_m² × collector_area_m²) / 1000`
- **Electrical (kW)** = raw × `solar_conversion_efficiency` × `power_conditioning_efficiency`
- **Laser out (kW)** = electrical × `laser_conversion_efficiency`

### Aphrodite

Incoming laser may be **capped** by `max_receive_power_kw`.

- Captured → received → buffered → retransmitted using `beam_capture_efficiency`, `laser_receiver_efficiency`, `buffer_efficiency`, `laser_retransmit_efficiency`.

### Gaia

- Capture → receive → conditioning using configured efficiencies.
- Optional **microwave path** to ground uses `microwave_conversion_efficiency`, then ground `microwave_capture_efficiency` and `rectenna_conversion_efficiency`.

## Constellation Scale

Baseline counts (12 Helios, 12 Aphrodite, 3 Gaia, 1 ground site) describe future multi-node simulation; **Milestone 1** uses a **single representative string** for the static calculator.

## Limitations

- No pointing loss, atmospheric loss, or diffraction model in v0.1 static chain.
- No simultaneous multi-link aggregation.
