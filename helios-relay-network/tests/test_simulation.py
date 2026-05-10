from __future__ import annotations

import copy
from pathlib import Path

from src.config_loader import load_config
from src.simulation import run_simulation


def test_simulation_initializes_and_one_day(tmp_path: Path) -> None:
    cfg = copy.deepcopy(load_config())
    cfg["simulation_days"] = 1
    cfg["time_step_hours"] = 1
    stats = run_simulation(cfg, outputs_dir=tmp_path)
    assert stats["total_steps"] == 24
    assert stats["duration_hours"] == 24.0
    assert (tmp_path / "event_log.csv").exists()
    assert (tmp_path / "power_results.csv").exists()
    assert (tmp_path / "summary_report.txt").exists()
    assert (tmp_path / "viz" / "index.html").exists()
    assert (tmp_path / "viz" / "power_delivery.png").exists()
    assert len(stats["power_rows"]) == 24
    assert stats["energy_orbit_kwh"] >= 0.0


def test_simulation_full_baseline_duration(tmp_path: Path) -> None:
    cfg = copy.deepcopy(load_config())
    stats = run_simulation(cfg, outputs_dir=tmp_path)
    assert stats["total_steps"] == 720
    assert len(stats["power_rows"]) == 720
    assert len(stats["events"]) > 0
