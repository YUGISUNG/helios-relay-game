# Software architecture

The app stays on the original vanilla JavaScript/HTML/CSS stack. Node is a development and local-serving tool, not a runtime backend. Static files can be hosted under a repository subpath because asset imports and fetches are relative.

`src/model.js` owns scenario validation, deterministic calculations and Markdown report generation. It has no DOM, renderer, clock or random-number dependency. Every call returns a complete ledger and a copy of the inputs needed to reproduce it.

`game.js` retains the mission state machine, controls, instructional sequence and mission power readouts. It calls the engine, gates mission readouts, and exposes full-chain estimates to the comparison, table and downloads. Inputs remain in the DOM during interaction to preserve pointer drag and keyboard focus.

The opening network view uses `src/network-map.js` to place local planet images and station artwork on a canvas. It reads the current route, panel angle and stage powers from the mission. A cached layer holds the sky, planets, hardware and labels. Only active links animate, and the map respects reduced-motion preferences.

`src/spacecraft.js` loads on the first visit to Spacecraft and reads the current controls. It never calculates power. It owns Three.js geometry, materials, camera constraints, resize handling and cleanup. One sunlight direction is derived from the craft's fixed orientation; the array normal starts aligned to that direction. Hinges rotate about the local support axis.

Three.js is pinned in `package-lock.json`. `scripts/build.js` copies its core modules, OrbitControls and license to `vendor/three/`, then packages the static site into `dist/`. The checked-in vendor files permit local HTTP use without a CDN or package installation. No bundler or frontend framework was introduced.

The recovered `helios-relay-network/` Python tool remains runnable independently. Its stages informed the browser ledger. A cross-language test uses matched controls and fractions to verify static output parity on both routes. Its time-series defaults, routing and thermal proxies are not synchronized with the browser scenarios and are not advertised as equivalent predictions.

Rendering failures fall back to the 2D map. A missing Earth image produces a basic globe and a visible status message. A failed scenario load prevents a misleading partial run and displays an error.

## Rendering budget

Initial target: fewer than 150 draw calls and 50,000 triangles; device pixel ratio capped at 1.5 (1 in low-power mode). The scene uses one 5,400 × 2,700 Earth texture, a small procedural panel texture and no post-processing chain. Clouds were deferred rather than adding an unverified weather texture. The actual browser measurements are recorded in the validation report.

Rendering skips hidden tabs/views. ResizeObserver follows the scene container. Page teardown stops the animation loop, disconnects the observer, disposes OrbitControls, geometries, materials, textures and renderer, and removes its button listeners. The page reloads if restored from the back-forward cache, recreating resources after teardown.
