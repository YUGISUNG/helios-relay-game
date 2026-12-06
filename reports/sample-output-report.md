# Helios Relay Simulator — simulation report

Scenario: Baseline relay network

Simulation version: 0.1.0

Route: Sun → Mercury → Earth → Ground

## Results

| Quantity | Value |
|---|---:|
| Incident solar power | 1800.000000 MW |
| Captured solar power | 1738.666487 MW |
| Earth optical received | 53.402621 MW |
| Usable electrical output | 12.711533 MW |
| Total losses | 1787.288467 MW |
| End-to-end efficiency | 0.706196% |

Denominator: Incident solar power on the selected collecting area facing the Sun (MW).

## Collector comparison

Helios uses 2000 collector spacecraft with 99.09 m² each. Power figures cover the total collecting area.

The selected collecting area is 198179.66252913975 m². The scenario reference is 198179.7 m².

A face-on collector receives 1361 W/m² near Earth (1 AU), 9082.7 W/m² at the Mercury reference distance (0.38709927 AU). Sunlight in MW = area × flux ÷ 1,000,000.

The collector produces a modeled 75.208279 MW near Earth and 501.904332 MW near Mercury.

Same collecting area, tilt, thermal retention and conversion efficiency. Electrical output is at the collector before power conditioning. Actual panel temperatures and cell coverage are unknown.

The final optical link assumes a capture fraction of 35.000%. Actual grid delivery remains unknown.

## Stage ledger

| Stage | Input MW | Output MW | Loss MW | Retained | Basis |
|---|---:|---:|---:|---:|---|
| Projected solar capture | 1800.000000 | 1738.666487 | 61.333513 | 0.965926 | geometric principle |
| Thermal retention proxy | 1738.666487 | 1568.451038 | 170.215449 | 0.902100 | hypothetical |
| Solar to electricity | 1568.451038 | 501.904332 | 1066.546706 | 0.320000 | hypothetical |
| Collector conditioning | 501.904332 | 476.809116 | 25.095217 | 0.950000 | hypothetical |
| Electrical to optical | 476.809116 | 152.578917 | 324.230199 | 0.320000 | hypothetical |
| Earth link capture (abstract) | 152.578917 | 53.402621 | 99.176296 | 0.350000 | hypothetical |
| Receiver alignment proxy | 53.402621 | 53.402621 | 0.000000 | 1.000000 | hypothetical |
| Receiver optical to electrical | 53.402621 | 26.701310 | 26.701310 | 0.500000 | hypothetical |
| Electrical to microwave | 26.701310 | 19.224944 | 7.476367 | 0.720000 | hypothetical |
| Ground link capture | 19.224944 | 15.379955 | 3.844989 | 0.800000 | hypothetical |
| Rectenna conversion | 15.379955 | 13.380561 | 1.999394 | 0.870000 | hypothetical |
| Grid conditioning | 13.380561 | 12.711533 | 0.669028 | 0.950000 | hypothetical |

## Reproduction inputs

```json
{
  "scenario": {
    "schemaVersion": 1,
    "version": "0.1.0",
    "scenarioName": "Baseline relay network",
    "description": "An abstract single-hop energy budget. All efficiency values are hypothetical inputs, not validated hardware performance.",
    "simulationOnly": true,
    "incidentSolarMW": 1800,
    "route": "direct",
    "controls": {
      "collectorCount": 2000,
      "angle": 15,
      "radiator": 80,
      "alignment": 0,
      "frequency": "reference"
    },
    "efficiencies": {
      "thermal": 0.93,
      "solarToElectric": 0.32,
      "conditioning": 0.95,
      "laser": 0.32,
      "spaceCapture": 0.35,
      "receiver": 0.5,
      "downlinkCapture": 0.8,
      "rectenna": 0.87,
      "grid": 0.95,
      "venusCapture": 0.7,
      "venusReceiver": 0.5,
      "venusBuffer": 0.85,
      "venusRetransmit": 0.5
    },
    "downlinkModes": {
      "conservative": 0.65,
      "reference": 0.72,
      "optimistic": 0.8
    },
    "assumptions": [
      {
        "id": "power",
        "basis": "hypothetical",
        "statement": "The default 1800 MW sizes an assumed face-on collecting area at Mercury. Actual cell coverage, panel layout and operating temperature remain unknown."
      },
      {
        "id": "angle",
        "basis": "literature-supported principle",
        "statement": "Projected area follows max(0, cos(theta)); theta is the panel-normal angle to sunlight. Shadowing and temperature dependence are omitted."
      },
      {
        "id": "stages",
        "basis": "hypothetical",
        "statement": "All stage fractions are sensitivity inputs. No stage efficiency or complete system is independently validated."
      },
      {
        "id": "thermal",
        "basis": "hypothetical",
        "statement": "Radiator setting scales a retention factor; this is not a temperature or thermal-system calculation."
      },
      {
        "id": "route",
        "basis": "hypothetical",
        "statement": "Optional Venus conversion stages preserve the original vision; fixed capture fractions cannot establish which real architecture performs best."
      }
    ],
    "sources": [
      {
        "title": "NASA OTPS: Space-Based Solar Power (2024)",
        "url": "https://www.nasa.gov/organizations/otps/space-based-solar-power-report/",
        "scope": "System-level challenges and research context; does not validate these coefficients."
      },
      {
        "title": "Caltech: Space Solar Power Demonstrator (2023)",
        "url": "https://www.caltech.edu/about/news/in-a-first-caltechs-space-solar-power-demonstrator-wirelessly-transmits-power-in-space",
        "scope": "Experimental wireless transfer precedent; not evidence for interplanetary delivery."
      },
      {
        "title": "PVsyst documentation: Cosine Effect",
        "url": "https://www.pvsyst.com/help/project-design/shadings/backtracking-strategy/cosine-effect.html",
        "scope": "Supports the projected-area relationship only; no support for numerical conversion efficiencies."
      }
    ]
  },
  "controls": {
    "areaM2": 198179.66252913975,
    "collectorCount": 2000,
    "spaceCapture": 0.35,
    "angle": 15,
    "radiator": 80,
    "alignment": 0,
    "frequency": "reference"
  },
  "route": "direct"
}
```

## Interpretation

The configured fractions retain 0.706196% of incident power. This result describes these inputs, not a forecast. Losses include missed capture as well as conversion losses; they are not all heat aboard a spacecraft.

## Limitations

- The stage ledger reports instantaneous power at the reference distance. Orbit playback and period estimates use separate time samples.
- Mission conversion and transmission efficiencies are assumptions. The collector comparison uses the same thermal retention at both locations and does not predict equipment temperature.
- The collector model divides the total collecting area equally among spacecraft. It gives them identical sunlight, controls and availability. Each spacecraft contributes an equal share of the aggregate output. Individual outages, spacecraft power needs and changes in link capture with swarm size are outside the model.
- No diffraction, pointing dynamics, eclipses, atmospheric weather, thermal balance, structural design, or cost validation.
- Spacecraft and Earth are illustrative and not to scale. The Earth inspection backdrop does not relocate the Mercury collector.

## Sources

- [NASA OTPS: Space-Based Solar Power (2024)](https://www.nasa.gov/organizations/otps/space-based-solar-power-report/): System-level challenges and research context; does not validate these coefficients.
- [Caltech: Space Solar Power Demonstrator (2023)](https://www.caltech.edu/about/news/in-a-first-caltechs-space-solar-power-demonstrator-wirelessly-transmits-power-in-space): Experimental wireless transfer precedent; not evidence for interplanetary delivery.
- [PVsyst documentation: Cosine Effect](https://www.pvsyst.com/help/project-design/shadings/backtracking-strategy/cosine-effect.html): Supports the projected-area relationship only; no support for numerical conversion efficiencies.
- [NASA Goddard · Solar irradiance](https://earth.gsfc.nasa.gov/climate/projects/solar-irradiance/science): Reference sunlight at Earth's distance, rounded to 1,361 W/m².
- [NASA/JPL · Approximate positions of the planets, Table 1](https://ssd.jpl.nasa.gov/planets/approx_pos.html): Mercury reference distance of 0.38709927 AU used for the inverse-square comparison.

Conceptual simulation only. Results do not demonstrate physical feasibility or validated hardware performance.
