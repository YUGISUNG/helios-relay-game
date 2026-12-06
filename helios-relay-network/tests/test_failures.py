from __future__ import annotations

import copy
from pathlib import Path

from src.config_loader import load_config
from src.simulation import run_simulation


def test_emergency_channel_fault_reduces_power(tmp_path: Path) -> None:
    cfg = copy.deepcopy(load_config())
    cfg["simulation_days"] = 1
    cfg["time_step_hours"] = 1
    cfg["failures"] = {"schedule": [{"at_step": 5, "type": "emergency_channel_loss"}]}
    stats = run_simulation(cfg, outputs_dir=tmp_path)
    assert stats["fault_events"] >= 1
    after = [r for r in stats["power_rows"] if r["timestamp_step"] > 5]
    assert any(r["orbit_power_kw"] == 0.0 for r in after)
