# Repository audit — 2026-12-06

The working copy began on local `main` at `316ea47355b52901858043dafca887aa88dc3e89`, six commits ahead of public `origin/main` (`23be3a6d5d97a72270e60655663d7e0dec3059d4`). The private backup's `main` was older. Both repositories held calculator commit `8c839c10b03da48333ea094c17120771b90ab16c` on `codex/add-helios-relay-calculator`.

The feature branch preserves those six commits and merges the calculator history. Local `.claude/settings.local.json` and `files.zip` were left out of the release. The existing license is MIT.

## Baseline

The browser app used vanilla HTML/CSS/JavaScript, a 2D canvas and nine mission steps. It fetched one scenario but kept its stage formulas inside `game.js`. There was no package manifest, automated browser suite, runtime report export or suitable 3D renderer. A local Edge run and screenshot established the original appearance before edits.

The Python branch supplied a modular calculator, placeholder circular orbits, routing gates, thermal reserve indices, deterministic failure injection, reports, charts and presentation materials. Its 22 tests pass with a project-local temporary directory. The default operating-system pytest directory was inaccessible in this session; that was a test-environment issue.

## Findings and corrections

| Finding | Release treatment |
|---|---|
| Original 913 MW / 51% figure mixed terminology and idealized stage losses | Retired as a current metric. In the old demo, 913/1800 is about 50.72%, but 913/1602 is about 56.99%. The denominator matters. |
| Later local model reported roughly 33 MW but omitted optical receiver conversion and ground-link capture | Added those stages from the recovered calculator, plus collector conditioning. |
| Array control peaked arbitrarily at 88° and never reached zero | Uses the cosine of the panel-normal angle to sunlight; 0° is face-on, 90° edge-on. The hinge matches this convention. |
| Temperature-like thermal margin was not a thermal solution | Relabeled as a tutorial reserve index; retention is explicitly hypothetical. |
| Frequency labels implied modeled propagation benefits | Replaced by conservative/reference/optimistic conversion assumptions. |
| Diffraction estimate treated a spot-area ratio as a fully grounded capture result | Active v0.1 model uses an explicit hypothetical capture fraction. The original input files remain archived. |
| Old orbital note claimed any multi-hop split is worse | That general claim is false. In its own simplified law, if full-distance capture is 0.1, two half-distance legs each give 0.4; their product is 0.16 before conversion losses. Real comparisons need additional physics. |
| Configured numeric fractions were called grounded without sufficiently specific support | Active fractions are all labeled hypothetical. Sources have explicit scopes. |
| Static samples could drift from the app | Reports, ledger and comparisons use `src/model.js`; samples are generated. |
| Canvas stretched with the tall control column | Fixed aspect ratio for the retained network map; independent responsive 3D viewport. |
| Slider input rebuilt the DOM and lost focus | Persistent input elements now update state without being replaced. |

## Integration decision

Keep the browser app static. Add Three.js as a pinned dependency and vendor the needed modules for offline-capable local serving. Add a pure model module rather than introducing a framework. Restore the Python tool intact as a separate research subsystem and verify static conversion parity, rather than treating its simplified routing as a validated mission-analysis engine.

The older technical notes and presentation remain available for provenance. Their labels and introductory notices now distinguish historical work from current validation. Their detailed assertions have not all been independently checked.

GitHub Pages discovery returned HTTP 404 with the available login. No Pages settings were changed, and no live deployment is claimed on that evidence.
