#!/usr/bin/env python3
"""Single-file offline packer for Pocket Fish v2 (奇幻海洋大钓场 & 活体水族馆).

Bundles CSS, modular JS files, Base64-encoded offline MP3 voice clips (`game/audio/`),
and compressed 2D storybook art (`art/`) into one self-contained offline HTML file
at `games/pocket-fish/dist/index.html` (< 5MB target for iPad WKWebView).

Safety guarantees:
  - Single-pass regex replacement (replaced payloads are never re-scanned)
  - `</script` escaping (`<\\/script`) inside all inline script blocks
  - `</style` escaping (`<\\/style`) inside inline style blocks
  - Automatic image optimization via Pillow WebP / cwebp / ffmpeg / sips / raw fallback
"""

from __future__ import annotations

import base64
import io
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

JS_MODULES = [
    "catalog.js",
    "profile.js",
    "mission.js",
    "fishing.js",
    "audio.js",
    "renderer.js",
    "ui.js",
    "game.js",
]

END_SCRIPT_RE = re.compile(r"</script", re.IGNORECASE)
END_STYLE_RE = re.compile(r"</style", re.IGNORECASE)
BLOCK_RE = re.compile(
    r"<!--\s*PACK:(STYLE|SOUND_DATA|ART_DATA|SCRIPTS)\s*-->.*?<!--\s*/PACK:\1\s*-->",
    re.DOTALL,
)


def escape_inline_script(js_text: str) -> str:
    return END_SCRIPT_RE.sub(r"<\/script", js_text)


def escape_inline_style(css_text: str) -> str:
    return END_STYLE_RE.sub(r"<\/style", css_text)


def load_audio_base64_map(audio_dir: Path) -> dict[str, str]:
    sound_data: dict[str, str] = {}
    if not audio_dir.exists():
        return sound_data
    for mp3_path in sorted(audio_dir.glob("*.mp3")):
        raw = mp3_path.read_bytes()
        if not raw:
            continue
        b64 = base64.b64encode(raw).decode("ascii")
        sound_data[mp3_path.stem] = f"data:audio/mpeg;base64,{b64}"
    return sound_data


def _art_spec(stem: str) -> tuple[str, int, int]:
    if stem.startswith("bg_"):
        return ("bg", 1280, 78)
    if stem.startswith("boat_") or stem.startswith("decor_"):
        return ("prop", 320, 82)
    return ("sprite", 256, 84)


def _compress_with_pillow(path: Path, stem: str) -> tuple[bytes, str] | None:
    try:
        from PIL import Image  # type: ignore
    except ImportError:
        return None
    kind, max_size, quality = _art_spec(stem)
    with Image.open(path) as img:
        w, h = img.size
        if kind == "bg":
            if w > max_size:
                new_h = max(1, int(round(h * (max_size / float(w)))))
                img = img.resize((max_size, new_h), Image.Resampling.LANCZOS)
            if img.mode not in ("RGB", "RGBA"):
                img = img.convert("RGB")
        else:
            if img.mode != "RGBA":
                img = img.convert("RGBA")
            if max(w, h) > max_size:
                img.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        img.save(buf, format="WEBP", quality=quality, method=5)
        return buf.getvalue(), "image/webp"


def _compress_with_cwebp(path: Path, stem: str) -> tuple[bytes, str] | None:
    cwebp_bin = shutil.which("cwebp")
    if not cwebp_bin:
        return None
    kind, max_size, quality = _art_spec(stem)
    with tempfile.TemporaryDirectory() as tmpdir:
        src = path
        sips_bin = shutil.which("sips")
        if sips_bin:
            resized = Path(tmpdir) / "resized.png"
            flag = "--resampleWidth" if kind == "bg" else "-Z"
            subprocess.run(
                [sips_bin, flag, str(max_size), str(path), "--out", str(resized)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=False,
            )
            if resized.exists() and resized.stat().st_size > 0:
                src = resized
        out_webp = Path(tmpdir) / "out.webp"
        res = subprocess.run(
            [cwebp_bin, "-quiet", "-q", str(quality), str(src), "-o", str(out_webp)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
        if res.returncode == 0 and out_webp.exists() and out_webp.stat().st_size > 0:
            return out_webp.read_bytes(), "image/webp"
    return None


def _compress_with_sips(path: Path, stem: str) -> tuple[bytes, str] | None:
    sips_bin = shutil.which("sips")
    if not sips_bin:
        return None
    kind, max_size, quality = _art_spec(stem)
    with tempfile.TemporaryDirectory() as tmpdir:
        if kind == "bg":
            out_file = Path(tmpdir) / "out.jpg"
            cmd = [
                sips_bin,
                "-s",
                "format",
                "jpeg",
                "-s",
                "formatOptions",
                str(quality),
                "--resampleWidth",
                str(max_size),
                str(path),
                "--out",
                str(out_file),
            ]
            mime = "image/jpeg"
        else:
            out_file = Path(tmpdir) / "out.png"
            cmd = [sips_bin, "-s", "format", "png", "-Z", str(max_size), str(path), "--out", str(out_file)]
            mime = "image/png"
        res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
        if res.returncode == 0 and out_file.exists() and out_file.stat().st_size > 0:
            return out_file.read_bytes(), mime
    return None


def encode_art_asset(path: Path) -> tuple[str, int, str]:
    stem = path.stem
    raw = path.read_bytes()
    orig_mime = "image/webp" if path.suffix.lower() == ".webp" else "image/png"
    for name, fn in (
        ("pillow-webp", _compress_with_pillow),
        ("cwebp", _compress_with_cwebp),
        ("sips", _compress_with_sips),
    ):
        res = fn(path, stem)
        if res is not None:
            out_bytes, mime = res
            if orig_mime == "image/webp" and len(out_bytes) >= len(raw):
                continue
            if len(out_bytes) < len(raw) or (orig_mime != "image/webp" and mime == "image/webp"):
                b64 = base64.b64encode(out_bytes).decode("ascii")
                return f"data:{mime};base64,{b64}", len(out_bytes), name
            break
    b64 = base64.b64encode(raw).decode("ascii")
    return f"data:{orig_mime};base64,{b64}", len(raw), "raw"


def load_art_base64_map(art_dir: Path) -> tuple[dict[str, str], dict[str, int]]:
    art_data: dict[str, str] = {}
    encoder_stats: dict[str, int] = {}
    if not art_dir.exists():
        return art_data, encoder_stats

    chosen: dict[str, Path] = {}
    for ext in ("*.png", "*.webp"):
        for p in sorted(art_dir.glob(ext)):
            if p.stat().st_size == 0:
                continue
            chosen[p.stem] = p

    for stem in sorted(chosen.keys()):
        uri, _sz, enc = encode_art_asset(chosen[stem])
        art_data[stem] = uri
        encoder_stats[enc] = encoder_stats.get(enc, 0) + 1

    return art_data, encoder_stats


def pack_game(game_dir: Path | None = None, output_path: Path | None = None) -> dict[str, object]:
    gdir = (game_dir or Path(__file__).resolve().parent).resolve()
    root_dir = gdir.parent
    out_file = (output_path or (root_dir / "dist" / "index.html")).resolve()
    out_file.parent.mkdir(parents=True, exist_ok=True)

    template = (gdir / "index.html").read_text(encoding="utf-8")
    css_text = (gdir / "style.css").read_text(encoding="utf-8")

    sound_map = load_audio_base64_map(gdir / "audio")
    sound_json = json.dumps(sound_map, ensure_ascii=True, separators=(",", ":"))
    sound_script = f"<script>\nwindow.SOUND_DATA = {escape_inline_script(sound_json)};\n</script>"

    art_dir = root_dir / "art"
    art_map, art_encoders = load_art_base64_map(art_dir)
    art_json = json.dumps(art_map, ensure_ascii=True, separators=(",", ":"))
    art_script = f"<script>\nwindow.ART_DATA = {escape_inline_script(art_json)};\n</script>"

    js_parts: list[str] = []
    for mod_name in JS_MODULES:
        mod_path = gdir / mod_name
        if not mod_path.exists():
            raise FileNotFoundError(f"Missing JS module: {mod_path}")
        src = mod_path.read_text(encoding="utf-8")
        js_parts.append(f"/* ===== {mod_name} ===== */\n{escape_inline_script(src)}")

    scripts_block = "<script>\n" + "\n\n".join(js_parts) + "\n</script>"
    style_block = f"<style>\n{escape_inline_style(css_text)}\n</style>"

    replacements = {
        "STYLE": style_block,
        "SOUND_DATA": sound_script,
        "ART_DATA": art_script,
        "SCRIPTS": scripts_block,
    }

    seen_blocks: set[str] = set()

    def single_pass_replace(match: re.Match[str]) -> str:
        key = match.group(1)
        seen_blocks.add(key)
        return replacements[key]

    bundled = BLOCK_RE.sub(single_pass_replace, template)

    missing = set(replacements.keys()) - seen_blocks
    if missing:
        raise RuntimeError(f"Template missing required PACK markers: {sorted(missing)}")

    out_file.write_text(bundled, encoding="utf-8")
    size_bytes = out_file.stat().st_size

    return {
        "output": str(out_file),
        "bytes": size_bytes,
        "audio_clips": len(sound_map),
        "art_assets": len(art_map),
        "art_encoders": art_encoders,
        "js_modules": len(JS_MODULES),
    }


def main() -> None:
    info = pack_game()
    kb = float(info["bytes"]) / 1024.0
    mb = kb / 1024.0
    size_str = f"{mb:.2f} MB" if mb >= 1.0 else f"{kb:.1f} KB"
    print(
        f"[pack.py] Built {info['output']} "
        f"({info['bytes']} bytes / {size_str}, "
        f"{info['js_modules']} JS modules, {info['art_assets']} art assets, {info['audio_clips']} audio clips)"
    )
    if info["art_encoders"]:
        print(f"[pack.py] Art compression breakdown: {info['art_encoders']}")


if __name__ == "__main__":
    main()
