#!/usr/bin/env python3
"""Generate compact offline English child MP3 voice clips for Pocket Fish v2.

Uses Microsoft Edge TTS (`edge_tts`) with cheerful child voice `en-US-AnaNeural`.
Covers:
  - Numbers 0-10
  - Colors & sizes (big / small)
  - All 18 marine species English names
  - Captain mission phrases, encouragement & Pirate Chest math lock prompts
  - Aquarium poke reaction exclamations

Optional 32kbps mono MP3 compression via `ffmpeg` if installed.
"""

from __future__ import annotations

import argparse
import asyncio
import os
import shutil
import subprocess
import sys
from pathlib import Path

CHILD_VOICE = "en-US-AnaNeural"

CLIPS = [
    # Numbers 0-10
    ("num_0", CHILD_VOICE, "Zero!", "-5%"),
    ("num_1", CHILD_VOICE, "One!", "-5%"),
    ("num_2", CHILD_VOICE, "Two!", "-5%"),
    ("num_3", CHILD_VOICE, "Three!", "-5%"),
    ("num_4", CHILD_VOICE, "Four!", "-5%"),
    ("num_5", CHILD_VOICE, "Five!", "-5%"),
    ("num_6", CHILD_VOICE, "Six!", "-5%"),
    ("num_7", CHILD_VOICE, "Seven!", "-5%"),
    ("num_8", CHILD_VOICE, "Eight!", "-5%"),
    ("num_9", CHILD_VOICE, "Nine!", "-5%"),
    ("num_10", CHILD_VOICE, "Ten!", "-5%"),
    # Sizes, colors & connectors
    ("word_big", CHILD_VOICE, "big", "-5%"),
    ("word_small", CHILD_VOICE, "small", "-5%"),
    ("word_fish", CHILD_VOICE, "fish!", "-5%"),
    ("word_plus", CHILD_VOICE, "plus", "-5%"),
    ("color_orange", CHILD_VOICE, "orange", "-5%"),
    ("color_yellow", CHILD_VOICE, "yellow", "-5%"),
    ("color_green", CHILD_VOICE, "green", "-5%"),
    ("color_pink", CHILD_VOICE, "pink", "-5%"),
    ("color_red", CHILD_VOICE, "red", "-5%"),
    ("color_purple", CHILD_VOICE, "purple", "-5%"),
    ("color_blue", CHILD_VOICE, "blue", "-5%"),
    ("color_white", CHILD_VOICE, "white", "-5%"),
    # All 18 Marine Species
    ("fish_clownfish", CHILD_VOICE, "clownfish!", "-4%"),
    ("fish_starfish", CHILD_VOICE, "starfish!", "-4%"),
    ("fish_yellow_tang", CHILD_VOICE, "yellow tang!", "-4%"),
    ("fish_pufferfish", CHILD_VOICE, "pufferfish!", "-4%"),
    ("fish_turtle", CHILD_VOICE, "sea turtle!", "-4%"),
    ("fish_red_snapper", CHILD_VOICE, "red snapper!", "-4%"),
    ("fish_octopus", CHILD_VOICE, "octopus!", "-4%"),
    ("fish_hammerhead", CHILD_VOICE, "hammerhead shark!", "-4%"),
    ("fish_great_white", CHILD_VOICE, "great white shark!", "-4%"),
    ("fish_penguin", CHILD_VOICE, "emperor penguin!", "-4%"),
    ("fish_seal", CHILD_VOICE, "snow seal!", "-4%"),
    ("fish_narwhal", CHILD_VOICE, "narwhal!", "-4%"),
    ("fish_orca", CHILD_VOICE, "orca!", "-4%"),
    ("fish_jellyfish", CHILD_VOICE, "glowing jellyfish!", "-4%"),
    ("fish_anglerfish", CHILD_VOICE, "anglerfish!", "-4%"),
    ("fish_electric_eel", CHILD_VOICE, "electric eel!", "-4%"),
    ("fish_blue_whale", CHILD_VOICE, "blue whale!", "-4%"),
    ("fish_submarine", CHILD_VOICE, "yellow submarine!", "-4%"),
    # Fishing mission & Pirate Chest phrases
    ("phrase_catch", CHILD_VOICE, "Catch", "-4%"),
    ("phrase_catch_a", CHILD_VOICE, "Catch a", "-4%"),
    ("phrase_yay", CHILD_VOICE, "Yay! You caught a", "-2%"),
    ("phrase_awesome", CHILD_VOICE, "Awesome! You got the", "-2%"),
    ("phrase_great", CHILD_VOICE, "Great job!", "-2%"),
    ("phrase_haha", CHILD_VOICE, "Haha! A", "-2%"),
    ("phrase_keep_looking", CHILD_VOICE, "Let's keep looking!", "-3%"),
    ("phrase_treasure_chest", CHILD_VOICE, "Pirate treasure chest!", "-2%"),
    ("phrase_count_pearls", CHILD_VOICE, "Count the pearls!", "-4%"),
    ("phrase_treasure_open", CHILD_VOICE, "Hooray! Treasure open! Look, a giant fish!", "-2%"),
    ("phrase_try_again", CHILD_VOICE, "Almost! Try again!", "-4%"),
    ("phrase_boss_time", CHILD_VOICE, "Boss time! Catch the giant sea friend!", "-2%"),
    ("phrase_level_clear", CHILD_VOICE, "Level clear! Awesome job!", "-2%"),
    ("phrase_grand_champion", CHILD_VOICE, "Hooray! You beat all levels! Ocean explorer champion!", "-2%"),
    # Aquarium poke reactions
    ("poke_wiggle", CHILD_VOICE, "Wiggle wiggle!", "+2%"),
    ("poke_twinkle", CHILD_VOICE, "Twinkle star!", "+2%"),
    ("poke_zoom", CHILD_VOICE, "Zoom zoom!", "+4%"),
    ("poke_puff", CHILD_VOICE, "Puff! Big balloon!", "+2%"),
    ("poke_peekaboo", CHILD_VOICE, "Peek-a-boo!", "+2%"),
    ("poke_splash", CHILD_VOICE, "Splash splash!", "+2%"),
    ("poke_ink", CHILD_VOICE, "Squirt! Ink cloud!", "+2%"),
    ("poke_chomp", CHILD_VOICE, "Chomp chomp! Hi!", "+2%"),
    ("poke_shark_hi", CHILD_VOICE, "Hello! Big shark!", "+0%"),
    ("poke_waddle", CHILD_VOICE, "Waddle waddle!", "+2%"),
    ("poke_clap", CHILD_VOICE, "Clap clap!", "+2%"),
    ("poke_magic", CHILD_VOICE, "Magic horn!", "+2%"),
    ("poke_orca", CHILD_VOICE, "Splash! Super orca!", "+2%"),
    ("poke_glow", CHILD_VOICE, "Glow glow!", "+2%"),
    ("poke_bulb", CHILD_VOICE, "Flash! Little lamp!", "+2%"),
    ("poke_zap", CHILD_VOICE, "Zap zap! Sparkle!", "+4%"),
    ("poke_whale", CHILD_VOICE, "Whoa! Giant whale!", "+0%"),
    ("poke_honk", CHILD_VOICE, "Toot toot! Submarine!", "+2%"),
]


async def synth_one(
    edge_tts_mod,
    out_dir: Path,
    ffmpeg_bin: str | None,
    key: str,
    voice: str,
    text: str,
    rate: str,
    force: bool,
    proxy: str | None,
):
    target = out_dir / f"{key}.mp3"
    if target.exists() and target.stat().st_size > 128 and not force:
        return key, "skipped", target.stat().st_size

    raw_path = out_dir / f"{key}.raw.mp3"
    kwargs = {"text": text, "voice": voice, "rate": rate}
    if proxy:
        kwargs["proxy"] = proxy

    last_err = None
    for attempt in range(4):
        try:
            raw_path.unlink(missing_ok=True)
            communicate = edge_tts_mod.Communicate(**kwargs)
            await communicate.save(str(raw_path))
            if raw_path.exists() and raw_path.stat().st_size > 128:
                break
        except Exception as err:  # noqa: BLE001
            last_err = err
            await asyncio.sleep(0.8 * (attempt + 1))
    else:
        raw_path.unlink(missing_ok=True)
        raise RuntimeError(f"Failed to synthesize {key} ({voice}): {last_err}")

    if ffmpeg_bin:
        cmd = [
            ffmpeg_bin,
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(raw_path),
            "-ac",
            "1",
            "-ar",
            "24000",
            "-b:a",
            "32k",
            str(target),
        ]
        subprocess.run(cmd, check=True)
        raw_path.unlink(missing_ok=True)
    else:
        raw_path.replace(target)

    return key, "generated", target.stat().st_size


async def main_async(args):
    try:
        import edge_tts  # type: ignore
    except ImportError:
        print("[record_voices] edge_tts not installed. Install via: pip install edge-tts", file=sys.stderr)
        return 1

    out_dir = Path(args.output).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    for stale in out_dir.glob("*.raw.mp3"):
        stale.unlink(missing_ok=True)

    ffmpeg_bin = None if args.no_ffmpeg else shutil.which("ffmpeg")
    proxy = (
        os.environ.get("HTTPS_PROXY")
        or os.environ.get("https_proxy")
        or os.environ.get("HTTP_PROXY")
        or os.environ.get("http_proxy")
    )

    print(f"[record_voices] Output dir: {out_dir}")
    print(f"[record_voices] Voice: {CHILD_VOICE}, Clips: {len(CLIPS)}")
    print(f"[record_voices] ffmpeg: {'enabled (32kbps mono)' if ffmpeg_bin else 'not found (raw edge-tts mp3)'}")

    sem = asyncio.Semaphore(2)

    async def run_item(key: str, voice: str, text: str, rate: str):
        async with sem:
            return await synth_one(edge_tts, out_dir, ffmpeg_bin, key, voice, text, rate, args.force, proxy)

    results = await asyncio.gather(*(run_item(k, v, t, r) for k, v, t, r in CLIPS))

    total_bytes = 0
    generated = 0
    skipped = 0
    for key, status, size in results:
        total_bytes += size
        if status == "generated":
            generated += 1
        else:
            skipped += 1

    print(
        f"[record_voices] Done: {generated} generated, {skipped} skipped, "
        f"total {len(results)} clips ({total_bytes / 1024:.1f} KB)"
    )
    return 0


def main():
    default_out = Path(__file__).resolve().parent / "audio"
    parser = argparse.ArgumentParser(description="Generate Edge TTS clips for Pocket Fish v2")
    parser.add_argument("--output", default=str(default_out), help="Target directory for .mp3 files")
    parser.add_argument("--force", action="store_true", help="Regenerate existing .mp3 files")
    parser.add_argument("--no-ffmpeg", action="store_true", help="Skip ffmpeg 32kbps compression")
    args = parser.parse_args()
    raise SystemExit(asyncio.run(main_async(args)))


if __name__ == "__main__":
    main()
