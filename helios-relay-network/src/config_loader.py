"""Load JSON configuration for the simulation."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any


def load_config(path: str | Path | None = None) -> dict[str, Any]:
    """
    Load baseline configuration from JSON.

    If path is None, resolves config/baseline_config.json relative to the
    project root (parent of src/).
    """
    if path is None:
        root = Path(__file__).resolve().parent.parent
        path = root / "config" / "baseline_config.json"
    path = Path(path)
    with path.open(encoding="utf-8") as f:
        return json.load(f)
