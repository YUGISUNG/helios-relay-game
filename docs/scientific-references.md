# Scientific references and their scope

Reviewed for this release on 2026-12-06. None of these sources validates the numerical coefficients in the supplied scenarios.

1. [PVsyst documentation — Cosine Effect](https://www.pvsyst.com/help/project-design/shadings/backtracking-strategy/cosine-effect.html). Supports using the angle between a panel normal and sunlight to calculate projected-area loss. It does not justify the thermal proxy or conversion fractions.
2. [NASA Office of Technology, Policy, and Strategy — Space-Based Solar Power](https://www.nasa.gov/organizations/otps/space-based-solar-power-report/), January 2024. Provides system-level research context and discusses the challenges of space-based power. Helios does not reproduce that report's system analysis.
3. [Caltech — Space Solar Power Demonstrator wirelessly transmits power in space](https://www.caltech.edu/about/news/in-a-first-caltechs-space-solar-power-demonstrator-wirelessly-transmits-power-in-space), June 2023. Establishes experimental precedent for wireless transfer in space. It does not establish utility-scale or interplanetary power delivery.

The older `tech-gaps/` documents contain additional references and engineering arguments. Those are historical research notes, not a reviewed source base for this release. Their citations and derived claims require separate verification before reuse in an investor claim or model coefficient.

For v0.2, each proposed coefficient needs a specific source, operating conditions, uncertainty range and an explanation of whether those conditions apply to the modeled system. Independent review is still outstanding.
