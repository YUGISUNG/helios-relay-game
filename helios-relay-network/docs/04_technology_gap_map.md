# Technology Gap Map

This project acknowledges large gaps between a spreadsheet-style simulation and a real system.

| Area | Simulation v0.1 | Real system needs |
|------|-----------------|-------------------|
| Orbits | Circular, coplanar placeholder | Ephemerides, perturbations, station-keeping |
| Pointing | Not modeled | Fine guidance, vibration, calibration |
| Lasers / optics | Efficiency products | Wavefront, coherence, thermal lensing, safety |
| Atmosphere / weather | Not modeled for space links | For ground: rain fade, winds, aviation |
| HPRP | Stub | Crypto, latency, fault containment, human factors |
| Thermal | Stub | Detailed balance, radiators, transients |
| Reliability | Not modeled | Redundancy, sparing, maintenance |

**Positioning:** deliver a **transparent, testable** virtual prototype; mark speculative features clearly in code and docs.
