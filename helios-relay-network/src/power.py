"""
Static power-chain calculations for the Helios Relay Network.

This is a first-pass, conceptual model. Efficiencies are illustrative, not
certified engineering values.
"""

from __future__ import annotations

from typing import Any


def calculate_helios_power(
    solar_intensity_w_m2: float,
    collector_area_m2: float,
    solar_efficiency: float,
    conditioning_efficiency: float,
    laser_efficiency: float,
) -> dict[str, float]:
    """Helios collector: solar → electrical → laser output (single string)."""
    raw_solar_kw = (solar_intensity_w_m2 * collector_area_m2) / 1000.0
    electrical_kw = raw_solar_kw * solar_efficiency * conditioning_efficiency
    laser_kw = electrical_kw * laser_efficiency
    return {
        "raw_solar_input_kw": raw_solar_kw,
        "electrical_power_kw": electrical_kw,
        "laser_output_kw": laser_kw,
    }


def calculate_aphrodite_relay(
    incoming_laser_kw: float,
    beam_capture_efficiency: float,
    receiver_efficiency: float,
    buffer_efficiency: float,
    retransmit_efficiency: float,
    max_receive_power_kw: float | None = None,
) -> dict[str, float]:
    """
    Aphrodite relay: capture → receive → buffer → retransmit.

    If max_receive_power_kw is set, incoming laser is capped before the chain.
    """
    capped_in = incoming_laser_kw
    if max_receive_power_kw is not None:
        capped_in = min(capped_in, max_receive_power_kw)

    captured_kw = capped_in * beam_capture_efficiency
    after_receiver_kw = captured_kw * receiver_efficiency
    after_buffer_kw = after_receiver_kw * buffer_efficiency
    outbound_laser_kw = after_buffer_kw * retransmit_efficiency

    return {
        "captured_input_kw": captured_kw,
        "converted_buffered_power_kw": after_buffer_kw,
        "outbound_laser_kw": outbound_laser_kw,
    }


def calculate_gaia_orbit_delivery(
    incoming_laser_kw: float,
    beam_capture_efficiency: float,
    receiver_efficiency: float,
    conditioning_efficiency: float,
    max_receive_power_kw: float | None = None,
) -> dict[str, float]:
    """Gaia: laser capture → DC conditioning → usable orbit bus power."""
    capped_in = incoming_laser_kw
    if max_receive_power_kw is not None:
        capped_in = min(capped_in, max_receive_power_kw)

    captured_kw = capped_in * beam_capture_efficiency
    after_receiver_kw = captured_kw * receiver_efficiency
    orbit_power_kw = after_receiver_kw * conditioning_efficiency

    return {
        "captured_input_kw": captured_kw,
        "delivered_orbit_power_kw": orbit_power_kw,
    }


def calculate_ground_delivery(
    orbit_power_kw: float,
    microwave_conversion_efficiency: float,
    microwave_capture_efficiency: float,
    rectenna_conversion_efficiency: float,
) -> dict[str, float]:
    """Earth orbit → microwave → rectenna → grid-side electrical (simplified)."""
    microwave_kw = orbit_power_kw * microwave_conversion_efficiency
    at_rectenna_kw = microwave_kw * microwave_capture_efficiency
    ground_kw = at_rectenna_kw * rectenna_conversion_efficiency
    return {
        "microwave_radiated_kw": microwave_kw,
        "power_at_rectenna_kw": at_rectenna_kw,
        "delivered_ground_power_kw": ground_kw,
    }


def calculate_full_power_chain(config: dict[str, Any]) -> dict[str, Any]:
    """
    Run Helios → Aphrodite → Gaia → optional ground for one conceptual link.

    Uses Mercury-region solar intensity for Helios per baseline architecture.
    """
    mercury = config["zones"]["mercury"]
    helios_cfg = config["helios"]
    aph_cfg = config["aphrodite"]
    gaia_cfg = config["gaia"]
    ground_cfg = config["ground_site"]

    helios = calculate_helios_power(
        mercury["solar_intensity_w_m2"],
        helios_cfg["collector_area_m2"],
        helios_cfg["solar_conversion_efficiency"],
        helios_cfg["power_conditioning_efficiency"],
        helios_cfg["laser_conversion_efficiency"],
    )

    aph = calculate_aphrodite_relay(
        helios["laser_output_kw"],
        aph_cfg["beam_capture_efficiency"],
        aph_cfg["laser_receiver_efficiency"],
        aph_cfg["buffer_efficiency"],
        aph_cfg["laser_retransmit_efficiency"],
        max_receive_power_kw=aph_cfg.get("max_receive_power_kw"),
    )

    gaia = calculate_gaia_orbit_delivery(
        aph["outbound_laser_kw"],
        gaia_cfg["beam_capture_efficiency"],
        gaia_cfg["laser_receiver_efficiency"],
        gaia_cfg["power_conditioning_efficiency"],
        max_receive_power_kw=gaia_cfg.get("max_receive_power_kw"),
    )

    ground = calculate_ground_delivery(
        gaia["delivered_orbit_power_kw"],
        gaia_cfg["microwave_conversion_efficiency"],
        ground_cfg["microwave_capture_efficiency"],
        ground_cfg["rectenna_conversion_efficiency"],
    )

    return {
        "helios": helios,
        "aphrodite": aph,
        "gaia": gaia,
        "ground": ground,
    }
