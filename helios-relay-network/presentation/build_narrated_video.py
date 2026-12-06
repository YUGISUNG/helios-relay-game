"""
Build a full narrated MP4 from narration.yaml:
  render slide PNGs (Pillow) -> synthesize speech -> mux segments (bundled ffmpeg).

Default voice engine: pyttsx3 (offline, Windows SAPI). Set voice_engine: edge in YAML for
neural voices (requires network; uses edge-tts).

Run from repo root:
  pip install -r presentation/requirements-video.txt
  python presentation/generate_figure_assets.py
  python presentation/build_narrated_video.py

Output: presentation/output/helios_relay_narrated.mp4
"""

from __future__ import annotations

import asyncio
import shutil
import subprocess
import sys
import textwrap
from pathlib import Path

import imageio_ffmpeg
import yaml
from PIL import Image, ImageDraw, ImageFont

PRES = Path(__file__).resolve().parent
BUILD = PRES / "build_video"
OUT_DIR = PRES / "output"
YAML_PATH = PRES / "narration.yaml"
W, H = 1920, 1080
MARGIN = 72
TEXT_W = 980


def _font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        Path(r"C:\Windows\Fonts\segoeui.ttf"),
        Path(r"C:\Windows\Fonts\arial.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
    ]
    for p in candidates:
        if p.is_file():
            return ImageFont.truetype(str(p), size=size)
    return ImageFont.load_default()


def render_slide(
    title: str,
    bullets: list[str],
    subtitle: str | None,
    figure: Path | None,
) -> Image.Image:
    img = Image.new("RGB", (W, H), "#0b0f14")
    draw = ImageDraw.Draw(img)
    font_title = _font(44)
    font_sub = _font(26)
    font_body = _font(24)
    y = MARGIN

    tw = 42 if figure is None else 30
    for line in textwrap.wrap(title, width=tw) or [title]:
        draw.text((MARGIN, y), line, fill="#e6edf3", font=font_title)
        y += 50
    y += 8
    if subtitle:
        draw.text((MARGIN, y), subtitle, fill="#8b949e", font=font_sub)
        y += 40

    text_right = W - MARGIN
    if figure is not None and figure.is_file():
        text_right = MARGIN + TEXT_W
        try:
            fig = Image.open(figure).convert("RGB")
            box_w, box_h = W - text_right - MARGIN, H - y - MARGIN
            fig.thumbnail((box_w, box_h), Image.Resampling.LANCZOS)
            fx = text_right + (box_w - fig.width) // 2
            fy = y + (box_h - fig.height) // 2
            img.paste(fig, (fx, fy))
        except OSError:
            pass

    bw = 46 if figure is None else 32
    for b in bullets:
        if not b.strip():
            y += 12
            continue
        wrapped = textwrap.fill(b, width=bw)
        for line in wrapped.split("\n"):
            draw.text((MARGIN, y), line, fill="#c9d1d9", font=font_body)
            y += 32
            if y > H - MARGIN - 40:
                break
        y += 8
        if y > H - MARGIN - 40:
            break

    draw.rectangle([0, H - 36, W, H], fill="#161b22")
    draw.text((MARGIN, H - 30), "Helios Relay Network — conceptual simulation", fill="#6e7681", font=_font(18))
    return img


async def _edge_save(text: str, out_mp3: Path, voice: str) -> Path:
    import edge_tts

    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(str(out_mp3))
    return out_mp3


def _pyttsx3_save(text: str, out_base: Path, rate: int) -> Path:
    import pyttsx3

    wav = out_base.with_suffix(".wav")
    engine = pyttsx3.init()
    engine.setProperty("rate", rate)
    engine.save_to_file(text, str(wav))
    engine.runAndWait()
    return wav


def synthesize_narration(
    text: str,
    out_stub: Path,
    *,
    voice_engine: str,
    voice: str,
    speech_rate: int,
) -> Path:
    """Return path to audio file (.mp3 from Edge, .wav from pyttsx3)."""
    if voice_engine.strip().lower() == "edge":
        mp3 = out_stub.with_suffix(".mp3")
        asyncio.run(_edge_save(text, mp3, voice))
        return mp3
    wav = _pyttsx3_save(text, out_stub, speech_rate)
    return wav


def _segment_video(ffmpeg: str, png: Path, audio: Path, out_mp4: Path) -> None:
    cmd = [
        ffmpeg,
        "-y",
        "-loop",
        "1",
        "-framerate",
        "1",
        "-i",
        str(png),
        "-i",
        str(audio),
        "-c:v",
        "libx264",
        "-tune",
        "stillimage",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-shortest",
        "-movflags",
        "+faststart",
        str(out_mp4),
    ]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr or r.stdout, file=sys.stderr)
        raise subprocess.CalledProcessError(r.returncode, cmd)


def _concat_videos(ffmpeg: str, segments: list[Path], out_mp4: Path) -> None:
    lst = BUILD / "concat_list.txt"
    with lst.open("w", encoding="utf-8") as f:
        for p in segments:
            f.write(f"file '{p.name}'\n")
    cmd = [
        ffmpeg,
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        str(lst.name),
        "-c",
        "copy",
        str(out_mp4.resolve()),
    ]
    r = subprocess.run(cmd, capture_output=True, text=True, cwd=str(BUILD))
    if r.returncode != 0:
        print(r.stderr or r.stdout, file=sys.stderr)
        raise subprocess.CalledProcessError(r.returncode, cmd)


def main() -> None:
    if not YAML_PATH.is_file():
        print(f"Missing {YAML_PATH}", file=sys.stderr)
        sys.exit(1)
    raw = yaml.safe_load(YAML_PATH.read_text(encoding="utf-8"))
    voice_engine = str(raw.get("voice_engine", "pyttsx3"))
    voice = str(raw.get("voice", "en-US-DavisNeural"))
    speech_rate = int(raw.get("speech_rate", 178))
    slides = raw["slides"]
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    shutil.rmtree(BUILD, ignore_errors=True)
    BUILD.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    segments: list[Path] = []
    for i, slide in enumerate(slides, start=1):
        sid = f"{i:03d}"
        title = str(slide["title"])
        subtitle = slide.get("subtitle")
        bullets = [str(b) for b in slide.get("bullets", [])]
        fig_rel = slide.get("figure")
        fig_path = (PRES / fig_rel) if fig_rel else None
        narration = str(slide["narration"]).strip()

        png = BUILD / f"slide_{sid}.png"
        audio_stub = BUILD / f"narr_{sid}"
        seg = BUILD / f"seg_{sid}.mp4"

        img = render_slide(title, bullets, subtitle, fig_path)
        img.save(png)
        audio_path = synthesize_narration(
            narration,
            audio_stub,
            voice_engine=voice_engine,
            voice=voice,
            speech_rate=speech_rate,
        )
        _segment_video(ffmpeg, png, audio_path, seg)
        segments.append(seg)
        print(f"Segment {i}/{len(slides)}: {title[:60]}...")

    out = OUT_DIR / "helios_relay_narrated.mp4"
    _concat_videos(ffmpeg, segments, out)
    print(f"Done: {out.resolve()}")


if __name__ == "__main__":
    main()
