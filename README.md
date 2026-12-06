# Helios Relay Simulator

**v0.1 — Investor Proof of Concept**

Helios is an early simulation tool for exploring space-based solar power networks. It follows incident sunlight through collection, conversion, transfer and ground delivery, so a reviewer can see which assumptions drive the result.

The long-term vision is a simulation and optimization platform for orbital energy infrastructure. This release establishes a reproducible software demonstration. It does not establish the feasibility of a Mercury–Venus–Earth power network.

![Completed Venus route in the interactive Helios network map](docs/images/network-map.webp)

## What works

- A nine-step mission sequence with live controls and power readouts.
- An interactive 3D spacecraft above Earth, with hinged solar panels driven by the same angle used in the calculation. Earth is an inspection backdrop; the modeled collector remains in the Mercury zone.
- A zoomable network map with solar imagery, textured planets, illustrated stations and live power readings for direct and Venus-relay routes.
- Baseline, degraded and hypothetical improved scenarios, calculated by one shared engine.
- An optional present-day technology view with published hardware ratings, experimental results and source links.
- A stage-by-stage power ledger, comparison bars and downloadable Markdown/JSON reports.
- Recovered Python research tools for circular-orbit approximations, routing, fault injection and time-step experiments.

## Start locally

The static app includes its renderer and imagery. With Node.js 22 or newer installed, run from this folder:

```powershell
npm start
```

Open http://127.0.0.1:8765. Alternatively, run `python -m http.server 8765 --bind 127.0.0.1`. Use HTTP; opening `index.html` directly will prevent scenario loading.

The mission summary above the map shows the sunlight intercepted by the collector, the electricity it generates, and modeled grid delivery. Open the collector calculation to change its area or inspect the same collector near Earth. The baseline starts at about 198,180 m², the collection area needed to intercept 1,800 MW of sunlight face-on at Mercury’s reference distance. The baseline divides this area equally among 2,000 separate Mercury satellites. Each gets about 99.09 m² of collecting area, equivalent to a square roughly 9.95 m across. Adjust the count to compare other splits or enter 1 to see the original single collector. Changing the count alone leaves the simulated power the same. The model uses the same sunlight, panel tilt and assumed transmission losses for all members. Individual spacecraft mass, shadowing, outages and the capacity of a shared receiver remain open engineering questions. Changing the comparison location leaves the actual mission in Mercury orbit.

The network map opens first. Hover over a setting or use its **?** button for an explanation. Tap a station or planet to learn its role. Keyboard users can press Tab to read help and Escape to dismiss it. To open the Venus route directly, use [the relay view](http://127.0.0.1:8765/?route=venus#view-network). Select a station below the map to zoom to it. On a phone, swipe across the map to follow the route. Moving pulses mark active transfers. Expand **Power through the network** for the amounts retained at each mission stage.

Choose **Run one year** to watch the deployed network operate with automatic panel tilt and cooling. The main map, controls, power readings and exports all follow the same simulated date. You can pause, scrub, or return to your manual mission. The controller uses an illustrative sunlight limit and keeps the selected route and hardware assumptions. [Start the automatic year](http://127.0.0.1:8765/?autoplay=1) · [Operating rules and limitations](docs/automatic-year.md)

Open **Orbit playback** above the map to follow the dashed laser link from Helios in Mercury orbit to Gaia in Earth orbit, directly or via the relay orbiting Venus. The Mercury symbols represent the selected collector population on an enlarged local orbit. Select **1 hour/s** to follow it while its host planet moves around the Sun. Choose one to five years, then press **Play** or drag the date slider. For example, pause on a date and turn the panel angle to 60°. The collector intercepts half the sunlight available that day. The station table shows how much power each stop receives and sends on, and the chart compares your grid output with the default settings across the chosen span. [Open the Venus route with playback](http://127.0.0.1:8765/?route=venus&orbits=1#view-network).

Each setting shows its effect in percent and megawatts, even before you deploy the collector. **Estimated grid power** compares your settings with the defaults for the same scenario and route. While playback is open, both estimates use the sunlight and route visibility at the selected date. When the Sun blocks a laser hop, that transmission pauses and the grid reads zero. Closing playback restores the steady-state estimate used by the mission and its exports. [Orbit and power assumptions](docs/orbit-playback.md)

Choose **Scenario → Present-day technology** to review what engineers have built and measured. The solar cell calculator loads Rocket Lab’s published test conditions. Enter the area covered by cells to see their estimated electrical output in watts. The other presets give the setting and scope of each experiment. Earth grid power reads **Unknown** because the available measurements do not cover the complete Helios route. Markdown and JSON downloads include the sources for the selected preset. Choose your previous scenario to return to your mission. [Open present-day technology](http://127.0.0.1:8765/?scenario=technology).

In **Spacecraft**, inspect one representative Helios satellite. Drag to orbit the camera and scroll to zoom. **Reset view** restores the starting position. **Slow orbit** is optional and respects reduced-motion preferences. Low-power quality limits rendering resolution. The panel slider uses 0° for a normal facing the Sun and 90° for an edge-on panel.

Choose a scenario and route, then advance the mission with the main action button. Mission readouts show activated stages. Within a modeled mission, the comparison, ledger and exports describe the complete chain for the current inputs. Changing routes restarts the mission steps and keeps the same inputs for comparison. Selecting a different modeled scenario or pressing Reset restores that scenario’s defaults. The exported mission reports include the collector calculation and both routes over the selected orbital span.

## Development and checks

```powershell
npm ci
npm test
npm run test:browser
npm run report
npm run build
python -m pytest helios-relay-network/tests -q --basetemp=.test-tmp-check
```

The browser suite uses installed Microsoft Edge. The model suite includes a Python parity check, so Python 3.10+ is also needed. The recovered calculator needs `python -m pip install -r helios-relay-network/requirements.txt` if its dependencies are absent. `npm run build` refreshes the pinned Three.js files under `vendor/` and copies the static app into `dist/`. No application framework migration is required.

## Method and results

The engine applies each retention fraction to the preceding stage's output. Captured solar power uses a cosine projection. Receiver optical-to-electrical conversion and ground-link capture are explicit stages. The sum of output and losses equals incident input within floating-point tolerance.

At the supplied direct-route defaults (15° incidence, radiator setting 80, alignment proxy 0, reference conversion mode):

| Scenario | Incident MW | Usable MW | Efficiency |
|---|---:|---:|---:|
| Baseline | 1,800 | 12.711533 | 0.706196% |
| Degraded | 1,800 | 4.249284 | 0.236071% |
| Hypothetical improved | 1,800 | 51.352428 | 2.852913% |

Efficiency is usable electrical output divided by **incident solar power on the face-on reference area**. These values are not comparable to an efficiency quoted against electrical transmitter input. Regenerate [the sample report](reports/sample-output-report.md) with `npm run report` after changing inputs.

All numerical conversion and capture fractions are hypothetical sensitivity inputs. Literature supports some modeling principles and the existence of small-scale experiments; it does not validate this network. [Assumptions](docs/simulation-assumptions.md), [mathematics](docs/mathematical-model.md), [references](docs/scientific-references.md) and [validation](docs/validation-report.md) describe the limits.

## Repository structure

| Location | Responsibility |
|---|---|
| `game.js`, `index.html`, `styles.css` | Mission sequence and interface |
| `src/model.js` | Pure calculation, input validation and reports |
| `src/network-map.js`, `src/network-bodies.js`, `src/network-hardware.js` | Route diagram, textured bodies and station artwork |
| `src/spacecraft.js` | Procedural 3D hardware, lighting and camera |
| `simulations/*-scenario.json` | Three active scenarios; `legacy-*` files are archival |
| `helios-relay-network/` | Recovered Python research calculator with its own assumptions |
| `tests/` | Model, parity and browser checks |
| `docs/`, `reports/` | Audit, technical documentation and generated examples |

The Python time-series model remains a separate research tool. Its routing gates and thermal indices are placeholders, and its native scenario uses kW rather than MW. Its receiver, conditioning and capture stages informed the browser engine; a parity test checks matched static inputs. Do not mix its default outputs with the browser scenario results.

## Research and commercial direction

Possible uses include early architecture discussions, teaching, sensitivity studies and reproducible concept reviews. Aerospace teams, satellite operators, universities and public research organizations are prospective users, not established customers. The [investor summary](docs/investor-summary.md) sets out risks and milestones without assuming revenue, funding or partnerships.

The next milestone is v0.2: source-traceable coefficients, independent technical review and model benchmarking. Later milestones cover mission analysis, optimization and an externally reviewed research prototype. See the [roadmap](docs/roadmap.md).

## License and attribution

Project code retains the [MIT license](LICENSE). Three.js is MIT-licensed with its notice in `vendor/three/LICENSE`. Earth imagery is credited to NASA Earth Observatory and is subject to NASA media-use guidance. See [asset sources](docs/asset-sources.md) and [network map imagery credits](assets/network/CREDITS.md). No NASA or Caltech endorsement is implied.
