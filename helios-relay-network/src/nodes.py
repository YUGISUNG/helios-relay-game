"""Satellite and ground node models for the time-stepped simulation."""

from __future__ import annotations

from typing import Any

from src import orbit as orbit_mod
from src.constants import KIND_APHRODITE, KIND_GAIA, KIND_HELIOS, KIND_RECTENNA
from src.thermal import clamp_margin, thermal_state_from_margin


class BaseNode:
    """Common node state: identity, availability, thermal margin."""

    def __init__(
        self,
        node_id: str,
        kind: str,
        config: dict[str, Any],
        *,
        thermal_start: float | None = None,
    ) -> None:
        self.node_id = node_id
        self.kind = kind
        self._config = config
        tcfg = config["thermal"]
        self.thermal_margin_percent = float(
            thermal_start if thermal_start is not None else tcfg["starting_margin_percent"]
        )
        self.online = True
        self.hprp_authenticated = True
        self.safe_mode = False

    def thermal_state(self) -> str:
        if self.safe_mode:
            from src.constants import THERMAL_BLACK

            return THERMAL_BLACK
        return thermal_state_from_margin(self.thermal_margin_percent, self._config["thermal"])

    def status_dict(self) -> dict[str, Any]:
        return {
            "node_id": self.node_id,
            "kind": self.kind,
            "online": self.online,
            "hprp_authenticated": self.hprp_authenticated,
            "thermal_margin_percent": self.thermal_margin_percent,
            "thermal_state": self.thermal_state(),
            "safe_mode": self.safe_mode,
        }


class HeliosCollector(BaseNode):
    def __init__(self, index: int, config: dict[str, Any], *, angle_deg: float) -> None:
        super().__init__(f"H{index:02d}", KIND_HELIOS, config)
        z = config["zones"]["mercury"]
        self.index = index
        self.angle_deg = angle_deg
        self.orbital_period_days = float(z["orbital_period_days"])

    def advance_orbit(self, dt_hours: float) -> None:
        self.angle_deg = orbit_mod.advance_angle_deg(
            self.angle_deg, self.orbital_period_days, dt_hours
        )

    def apply_transmit_thermal(self, drain: float) -> None:
        self.thermal_margin_percent = clamp_margin(self.thermal_margin_percent - drain)

    def status_dict(self) -> dict[str, Any]:
        d = super().status_dict()
        d["angle_deg"] = self.angle_deg
        return d


class AphroditeRelay(BaseNode):
    def __init__(self, index: int, config: dict[str, Any], *, angle_deg: float) -> None:
        super().__init__(f"A{index:02d}", KIND_APHRODITE, config)
        z = config["zones"]["venus"]
        self.index = index
        self.angle_deg = angle_deg
        self.orbital_period_days = float(z["orbital_period_days"])
        self.receiver_overload = False

    def advance_orbit(self, dt_hours: float) -> None:
        self.angle_deg = orbit_mod.advance_angle_deg(
            self.angle_deg, self.orbital_period_days, dt_hours
        )

    def apply_receive_transmit_thermal(self, recv_drain: float, tx_drain: float) -> None:
        self.thermal_margin_percent = clamp_margin(
            self.thermal_margin_percent - recv_drain - tx_drain
        )

    def status_dict(self) -> dict[str, Any]:
        d = super().status_dict()
        d["angle_deg"] = self.angle_deg
        d["receiver_overload"] = self.receiver_overload
        return d


class GaiaReceiver(BaseNode):
    def __init__(self, index: int, config: dict[str, Any], *, angle_deg: float) -> None:
        super().__init__(f"G{index:02d}", KIND_GAIA, config)
        z = config["zones"]["earth"]
        self.index = index
        self.angle_deg = angle_deg
        self.orbital_period_days = float(z["orbital_period_days"])
        self.beam_lock_ok = True

    def advance_orbit(self, dt_hours: float) -> None:
        self.angle_deg = orbit_mod.advance_angle_deg(
            self.angle_deg, self.orbital_period_days, dt_hours
        )

    def apply_receive_thermal(self, drain: float) -> None:
        self.thermal_margin_percent = clamp_margin(self.thermal_margin_percent - drain)

    def status_dict(self) -> dict[str, Any]:
        d = super().status_dict()
        d["angle_deg"] = self.angle_deg
        d["beam_lock_ok"] = self.beam_lock_ok
        return d


class RectennaSite(BaseNode):
    def __init__(self, index: int, config: dict[str, Any]) -> None:
        super().__init__(f"R{index:02d}", KIND_RECTENNA, config)
        self.index = index
        self.ground_safe = True

    def status_dict(self) -> dict[str, Any]:
        d = super().status_dict()
        d["ground_safe"] = self.ground_safe
        return d


def build_constellation(config: dict[str, Any]) -> dict[str, Any]:
    """Create Helios, Aphrodite, Gaia, and optional rectenna lists from config."""
    c = config["constellation"]
    nh, na, ng = int(c["helios_count"]), int(c["aphrodite_count"]), int(c["gaia_count"])
    ngnd = int(c.get("ground_site_count", 0))

    helios = [
        HeliosCollector(
            i,
            config,
            angle_deg=(360.0 / nh) * i,
        )
        for i in range(nh)
    ]
    aphrodite = [
        AphroditeRelay(
            i,
            config,
            angle_deg=(360.0 / na) * i + 15.0,
        )
        for i in range(na)
    ]
    gaia = [
        GaiaReceiver(
            i,
            config,
            angle_deg=(360.0 / ng) * i,
        )
        for i in range(ng)
    ]
    rectennas = [RectennaSite(i, config) for i in range(ngnd)]
    return {
        "helios": helios,
        "aphrodite": aphrodite,
        "gaia": gaia,
        "rectennas": rectennas,
    }
