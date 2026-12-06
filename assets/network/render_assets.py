"""Rebuild the network's four WebP plates from the images listed in CREDITS.md.

Requires Python, NumPy and Pillow. Download originals to a scratch directory:
    python render_assets.py path/to/originals
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
SURFACE_SIZE = 640
# Radius relative to half a plate's side. The extra border carries the atmosphere.
PLANET_PADDING = 1.12
SUN_PADDING = 1.48


def image_array(file):
    return np.array(Image.open(file).convert("RGB"), dtype=float) / 255


def sample_map(texture, lon, lat):
    height, width, _ = texture.shape
    x = ((lon / (2 * np.pi) + 0.5) * width - 0.5) % width
    y = np.clip((0.5 - lat / np.pi) * height - 0.5, 0, height - 1)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    x1, y1 = (x0 + 1) % width, np.minimum(y0 + 1, height - 1)
    wx, wy = (x - x0)[..., None], (y - y0)[..., None]
    top = texture[y0, x0] * (1 - wx) + texture[y0, x1] * wx
    bottom = texture[y1, x0] * (1 - wx) + texture[y1, x1] * wx
    return top * (1 - wy) + bottom * wy


def normal_grid(size, pad):
    axis = ((np.arange(size) + 0.5) / size * 2 - 1) * pad
    x, down = np.meshgrid(axis, axis)
    y = -down
    radius = np.hypot(x, y)
    z = np.sqrt(np.maximum(0, 1 - radius**2))
    return x, y, z, radius


def spherical_coordinates(x, y, z, center_lon, center_lat, roll):
    lo, la, ro = np.radians([center_lon, center_lat, roll])
    u = x * np.cos(ro) - y * np.sin(ro)
    v = x * np.sin(ro) + y * np.cos(ro)
    north = v * np.cos(la) + z * np.sin(la)
    latitude = np.arcsin(np.clip(north, -1, 1))
    longitude = lo + np.arctan2(u, z * np.cos(la) - v * np.sin(la))
    return longitude, latitude


def save_rgba(rgb, alpha, destination):
    pixels = np.concatenate((np.clip(rgb, 0, 1), np.clip(alpha, 0, 1)[..., None]), axis=2)
    image = Image.fromarray(np.rint(pixels * 255).astype(np.uint8))
    image.save(destination, quality=92, method=6, exact=False)


def render_planet(name, source, earth_day, dest):
    x, y, z, radius = normal_grid(SURFACE_SIZE, PLANET_PADDING)
    views = {"earth": (9, 16, -11), "mercury": (77, 10, -10), "venus": (18, -4, 18)}
    longitude, latitude = spherical_coordinates(x, y, z, *views[name])
    sunlight = np.maximum(0, -0.77 * x + 0.34 * y + 0.54 * z)
    # Gamma-space display shading: the self-shadowed half stays dark but legible.
    light = (0.058 + 0.97 * sunlight**0.52)[..., None]
    rim = np.clip(1 - z, 0, 1)
    coverage = np.clip((1 - radius) * SURFACE_SIZE / (2 * PLANET_PADDING) + 0.5, 0, 1)

    if name == "earth":
        surface = sample_map(image_array(earth_day), longitude, latitude)
        cloud = sample_map(image_array(source / "2k_earth_clouds.jpg"), longitude, latitude)[..., 0]
        clouds = np.clip(cloud**0.8 * 1.24, 0, 0.94)[..., None]
        surface = surface * (1 - clouds) + np.array([0.95, 0.98, 1.0]) * clouds
        surface = surface * light
        night = sample_map(image_array(source / "2k_earth_nightmap.jpg"), longitude, latitude)
        night_mask = np.clip((0.13 - sunlight) / 0.13, 0, 1)[..., None]
        surface += np.maximum(0, night - 0.08) * night_mask * 0.42
        # Rayleigh-coloured rim along the illuminated limb.
        atmosphere = np.array([0.23, 0.58, 1.0])
        illuminated_rim = np.clip((sunlight + 0.1) * 1.35, 0.02, 1)
        rim_light = (rim**2.4 * illuminated_rim * 0.82)[..., None]
        surface = surface * (1 - rim_light * 0.54) + atmosphere * rim_light
        halo = 0.64 * np.exp(-np.maximum(0, radius - 1) / 0.014) * illuminated_rim
    elif name == "venus":
        surface = sample_map(image_array(source / "2k_venus_atmosphere.jpg"), longitude, latitude)
        # Emphasize the folds of the cloud deck at overview sizes.
        surface = np.clip((surface - [0.78, 0.59, 0.34]) * 1.9 + [0.85, 0.69, 0.48], 0, 1)
        surface *= light
        atmosphere = np.array([1.0, 0.78, 0.48])
        rim_light = (rim**3 * sunlight * 0.45)[..., None]
        surface = surface * (1 - rim_light * 0.4) + atmosphere * rim_light
        halo = 0.33 * np.exp(-np.maximum(0, radius - 1) / 0.012) * sunlight
    else:
        surface = sample_map(image_array(source / "2k_mercury.jpg"), longitude, latitude)
        luminance = surface.mean(axis=2)
        luminance = np.clip((luminance - 0.39) * 1.95 + 0.55, 0, 1)
        surface = luminance[..., None] * np.array([1.0, 0.95, 0.89]) * light
        atmosphere = np.zeros(3)
        halo = np.zeros_like(radius)

    alpha = coverage + (1 - coverage) * halo
    premult = surface * coverage[..., None] + atmosphere * ((1 - coverage) * halo)[..., None]
    rgb = premult / np.maximum(alpha[..., None], 1e-9)
    save_rgba(rgb, alpha, dest / f"{name}.webp")


def render_sun(source, dest):
    # The SDO JPEG contains the disk and its off-limb corona in one exposure.
    image = Image.open(source / "sun-nasa.jpg").convert("RGB")
    thumb = image.resize((1024, 1024), Image.Resampling.LANCZOS)
    texture = np.array(thumb, dtype=float) / 255
    x, y, _, radius = normal_grid(1024, SUN_PADDING)
    # Solar disk radius is approximately 395 px on the 1024 px version.
    sx = np.clip(np.round(512 + x * 395), 0, 1023).astype(int)
    sy = np.clip(np.round(512 - y * 395), 0, 1023).astype(int)
    sampled = texture[sy, sx]
    energy = sampled[..., 0] * 0.72 + sampled[..., 1] * 0.28
    # Warm false colour and retain dark active-region contrast.
    red = np.clip(1.49 * energy**0.67, 0, 1)
    green = np.clip(0.95 * energy**0.91, 0, 1)
    blue = np.clip(0.34 * energy**1.63 + 0.33 * np.maximum(0, energy - 0.5), 0, 1)
    core = np.stack((red, green, blue), axis=2)
    outside = np.maximum(radius - 0.97, 0)
    bloom = (np.exp(-outside * 11) * 0.12 + np.exp(-outside * 3.4) * 0.018)
    bloom *= np.clip((1.42 - radius) / 0.18, 0, 1)
    # Fade the rectangular observation's outermost sample to avoid a hard seam.
    edge = np.maximum(np.abs(x), np.abs(y))
    recorded = np.clip((1.29 - edge) / 0.14, 0, 1)
    core = core * recorded[..., None] + bloom[..., None] * [1, 0.37, 0.04]
    smooth_edge = np.clip((1.48 - radius) / 0.09, 0, 1)
    core *= smooth_edge[..., None]
    img = Image.fromarray(np.uint8(np.clip(core, 0, 1) * 255))
    img = img.filter(ImageFilter.UnsharpMask(radius=1.05, percent=115, threshold=3))
    img.save(dest / "sun.webp", quality=91, method=6)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("originals", type=Path)
    parser.add_argument("--out", type=Path, default=HERE)
    parser.add_argument("--earth", type=Path, default=HERE.parent / "textures" / "earth-day.jpg")
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    render_sun(args.originals, args.out)
    for planet in ("mercury", "venus", "earth"):
        render_planet(planet, args.originals, args.earth, args.out)
