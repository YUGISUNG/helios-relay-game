from __future__ import annotations

import math

from src.config_loader import load_config
from src.power import (
    calculate_full_power_chain,
    calculate_gaia_orbit_delivery,
    calculate_ground_delivery,
    calculate_helios_power,
    calculate_aphrodite_relay,
)


def test_helios_raw_solar_kw():
    h = calculate_helios_power(1000.0, 100.0, 1.0, 1.0, 1.0)
    assert math.isclose(h["raw_solar_input_kw"], 100.0)


def test_helios_chain_order():
    h = calculate_helios_power(8500.0, 1500.0, 0.3, 0.9, 0.5)
    assert h["raw_solar_input_kw"] > h["electrical_power_kw"] > h["laser_output_kw"]


def test_aphrodite_monotonic_chain():
    a = calculate_aphrodite_relay(100.0, 0.7, 0.5, 0.85, 0.5)
    assert a["captured_input_kw"] == 70.0
    assert a["outbound_laser_kw"] < a["captured_input_kw"]


def test_aphrodite_max_receive_caps():
    a = calculate_aphrodite_relay(500.0, 1.0, 1.0, 1.0, 1.0, max_receive_power_kw=250.0)
    assert math.isclose(a["captured_input_kw"], 250.0)


def test_gaia_orbit_delivery():
    g = calculate_gaia_orbit_delivery(100.0, 0.7, 0.5, 0.9)
    assert math.isclose(g["delivered_orbit_power_kw"], 100.0 * 0.7 * 0.5 * 0.9)


def test_ground_delivery():
    gr = calculate_ground_delivery(100.0, 0.7, 0.8, 0.75)
    expected = 100.0 * 0.7 * 0.8 * 0.75
    assert math.isclose(gr["delivered_ground_power_kw"], expected)


def test_full_chain_loads_config():
    cfg = load_config()
    chain = calculate_full_power_chain(cfg)
    assert "helios" in chain and "ground" in chain
    assert chain["gaia"]["delivered_orbit_power_kw"] >= 0.0
