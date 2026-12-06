# Validation report — 2026-12-06

## Scope

Validation covers the software's arithmetic, integration and browser behavior. It does not validate a physical spacecraft, power network or any numerical efficiency assumption.

| Check | Result |
|---|---|
| Node model and route availability tests | 29 passed |
| Recovered Python tests | 22 passed |
| Edge browser integration tests | 37 passed |
| Static build | Completed; packaged app served successfully under `/dist/` |
| Normal-run browser console and asset requests | No errors in the full-mission test |
| Source whitespace check | Passed for project code; upstream vendor formatting and recovered Markdown hard breaks excluded |

The model suite checks conservation at every stage and across the chain, known arithmetic, the incident-power denominator, zero input, invalid inputs, all three scenarios on both routes, deterministic repeatability, report reproduction and matched-input parity with the recovered Python conversion functions. A boundary sweep covers 36 angle/radiator/alignment combinations.

Browser tests cover all nine mission steps, back/reset, JSON and Markdown downloads, angle endpoints and their visual hinge orientation, keyboard focus, scenario and route changes, the Venus map, camera orbit/zoom/reset, responsive widths of 1440/900/390 pixels, WebGL fallback and missing-texture reporting. The panel-normal dot product with the shared sunlight direction is checked against the endpoint calculation.

The network-map checks cover both route layouts, power readings during the mission, the Venus link returning to idle at zero power, station zoom and reset, and horizontal scrolling within the map at a 390 px viewport. The completed baseline Venus route delivered 1.890840 MW in the test run.

The tooltip checks cover all six simulation settings, keyboard access to map objects and calculation stages, and touch use at a 390 px viewport. Reading or dismissing help preserved the mission settings and progress.

The orbit renderer check follows the two spacecraft on the direct route and all three on the Venus route. It compares each drawn laser endpoint with the spacecraft on its local track as the date changes.

The solar visibility checks include the apparent direct crossing on April 29, 2027, an alignment with both stations on the same side of the Sun, and a blocked hop on each of the direct and Venus routes. During an interruption, the station table, grid chart and control readouts must agree. The checks also confirm power returns when the path clears.

The playback checks change every control while the timeline is paused, compare the MW at each stop with the model at the selected date, and change the route without losing the date. They also cover moving a slider during playback, pausing in a hidden tab, replaying from the end, and using the controls with the orbit window minimized on a phone-sized screen.

The collector checks cover the inferred reference area, zero area, independent changes to final-link capture, and electrical output at Earth and Mercury under matching assumptions. Browser checks follow custom area and capture values through a route change, an export, and a visit to the present-day technology view.

The period tests integrate sunlight over the open portions of a route, including a brief obstruction between hourly samples and an interval when both Venus hops are blocked. The five-year browser check compares both displayed route rows against the downloaded JSON. A zero-power input leaves the calculated times of solar blockage intact.

The automatic-year checks cover panel exposure and cooling across the orbit, power during a solar blockage, annual energy, and leap-day playback. Browser checks cover the live controls, route selection, report download, replay on a phone-sized screen and restoration of the previous manual settings.

The swarm checks compare a single collector with multiple satellites sharing the same area on both routes. They cover the network and orbit views, editable satellite count, reports and the automatic year. In the direct baseline from May 2033 to May 2034, 2,000 satellites with 99.09 m² each delivered a modeled average of 4.223 MW. A single collector with the same total area gave the same annual energy under identical assumptions.

## Observed issues resolved

The original pytest temporary folder denied access. Using a repository-local `--basetemp` allowed all recovered tests to run. The first browser run exposed camera damping after reset; clearing residual motion before resetting fixed the behavior. Visual inspection also led to wider mobile camera framing, compact mobile route/metric rows and a fix for a Windows text-encoding error. Browser assertions now verify the affected labels.

## Performance sample

In the spacecraft view, one local built-site run in headless Microsoft Edge 158 on Windows at 1440 × 1000 produced the following results.

- Navigation load event: approximately 907 ms on loopback.
- Transferred resources: approximately 4.15 MB, including the local Earth texture and unminified renderer modules.
- Mean sampled frame interval: approximately 17.25 ms over the collected window (about 58 frames/s).
- Draw calls: 76; triangles: 21,316.

The initial budget was fewer than 150 draw calls and 50,000 triangles, with pixel ratio capped at 1.5. This sample meets that geometry budget. Loopback load time is not an internet benchmark; headless timing is not a guarantee for other GPUs, mobile devices or browsers.

The opening network view loads four local WebP images totaling 372,374 bytes. The map redraws the background and hardware when its inputs or size change. Transfer pulses update at most 25 times per second and pause when the map is offscreen or reduced motion is active.

Desktop and mobile screenshots were inspected. Physical touch gestures, Safari, Firefox and low-end mobile GPU performance have not been validated. The 3D scene is one representative hardware study; clouds and the wider 3D mission environment remain future visual work.

## Reproduce

```powershell
npm ci
npm test
npm run test:browser
python -m pytest helios-relay-network/tests -q --basetemp=.test-tmp-check
npm run report
npm run build
```

The browser suite requires installed Edge; the parity test requires Python. Screenshot artifacts are generated under ignored `test-results/`. The recovered Python suite uses its own scenario and remains separate from browser assumptions.

## Remaining model risks

All numerical stage efficiencies are hypothetical. No ephemeris, diffraction, eclipse, thermal-balance, hardware, safety, economics or deployment validation is claimed. Historical technical notes contain unreviewed claims. The native Python model also uses simplified per-step thermal rules; a time-step sensitivity review is required before mission-analysis use. The next release should prioritize independent model review and benchmark cases.
