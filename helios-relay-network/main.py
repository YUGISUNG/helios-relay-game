"""
Helios Relay Network entry point: run the full time-stepped simulation and write outputs.
"""

from __future__ import annotations

import copy
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.config_loader import load_config
from src.simulation import run_simulation


def main() -> None:
    config = load_config()
    # Deep copy so optional CLI overrides later do not mutate on-disk semantics unexpectedly
    cfg = copy.deepcopy(config)
    out = ROOT / "outputs"
    stats = run_simulation(cfg, outputs_dir=out)
    print(f"Simulation complete: {stats['total_steps']} steps, "
          f"avg orbit power {stats['avg_orbit_power_kw']:.4f} kW, "
          f"handoffs {stats['handoffs']}.")
    print(f"Wrote outputs to {out.resolve()}")
    print(f"Visual summary: {(out / 'viz' / 'index.html').resolve()}")


if __name__ == "__main__":
    main()
