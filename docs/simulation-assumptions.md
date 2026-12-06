# Simulation assumptions

The three active files are `baseline-scenario.json`, `failure-scenario.json` and `improved-scenario.json`. Each carries its own input values, assumptions, source scopes and version. `schemaVersion: 1` identifies the new explicit input format; product version is 0.1.0. This release number is separate from the historical local scenario label 0.3.

| Item | Status |
|---|---|
| Cosine projected-area relationship | Supported modeling principle; ignores shadows, cell temperature and reflectance |
| Multiplication of retention fractions | Power accounting identity |
| Mercury collector count | The count divides total collecting area into equal shares. All collectors use the same sunlight, panel settings and capture assumptions. Individual orbits, mutual shade, failures and receiver capacity are outside the model. |
| Incident input of 1,800 MW | Assumed face-on input at Mercury’s reference distance, equivalent to about 198,180 m² of collecting area. The baseline divides this area equally among 2,000 independent satellites. The physical layout and active cell coverage are unknown. |
| Every conversion and capture fraction | Hypothetical; no independently validated coefficients |
| Thermal and alignment controls | Abstract sensitivity proxies |
| Spacecraft materials, Earth backdrop, scale and camera | Illustrative visualization |
| NASA Earth surface texture | Observational imagery; historical composite, not live weather |
| Python circular orbits and routing | Separate research approximation, not coupled to browser power coefficients |

The baseline uses 15° incidence, radiator setting 80, zero alignment offset and reference microwave conversion. Comparison bars use the same current controls and route across all three scenarios. Each uses its own final-link capture assumption until the user enters an override, which then applies to all three. Switching a scenario loads its defaults and resets the tutorial.

The degraded case lowers Earth capture, receiver conversion and downlink capture. The improved case raises solar conversion, optical conversion, Earth capture, receiver conversion and ground-link capture. Neither is an observed operating condition or technology forecast.

Orbit playback includes a solar-disk obstruction check between the host planets. The steady-state budget assumes open links. Both omit local spacecraft eclipses, propagation delays, thermal balance, storage, degradation, hardware availability and economics. It should be used to ask what evidence is missing, not to certify an architecture.
