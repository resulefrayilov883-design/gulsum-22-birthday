#!/usr/bin/env python3
"""
Renders wwwroot/data/film.json into an MP4 video (exports/gulsum-birthday-film.mp4)
using ImageMagick (for crisp Turkish UTF-8 frames) and FFmpeg (for Ken Burns motion,
fades, audio, and H.264 encoding).
"""

import json
import math
import os
import shutil
import struct
import subprocess
import tempfile
import wave

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WWWROOT = ROOT_DIR
FILM_JSON = os.path.join(WWWROOT, "data", "film.json")
EXPORTS_DIR = os.path.join(ROOT_DIR, "exports")
OUTPUT_MP4 = os.path.join(EXPORTS_DIR, "gulsum-birthday-film.mp4")

WIDTH = 1280
HEIGHT = 720
FPS = 24


def generate_ambient_wav(path: str, duration_sec: float) -> None:
    sample_rate = 22050
    total_samples = int(duration_sec * sample_rate)
    # Warm F major / D minor chord frequencies
    chords = [
        (349.23, 440.00, 523.25),
        (293.66, 349.23, 440.00),
        (392.00, 493.88, 587.33),
        (349.23, 440.00, 523.25),
    ]
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for i in range(total_samples):
            t = i / sample_rate
            chord = chords[int(t // 4.0) % len(chords)]
            env = 0.5 + 0.5 * math.sin(math.pi * (t % 4.0) / 4.0)
            fade_out = min(1.0, max(0.0, (duration_sec - t) / 2.0))
            fade_in = min(1.0, t / 1.5)
            val = sum(math.sin(2 * math.pi * f * t) for f in chord) / len(chord)
            sample = int(val * 0.22 * env * fade_in * fade_out * 32767)
            frames.extend(struct.pack("<h", max(-32767, min(32767, sample))))
        wf.writeframes(frames)


def render_scene_frame(scene: dict, out_png: str) -> None:
    caption = scene.get("caption", "")
    subtitle = scene.get("subtitle", "")
    scene_type = scene.get("type", "photo")

    if scene_type in ("title", "finale"):
        subprocess.run([
            "magick", "-size", f"{WIDTH}x{HEIGHT}",
            "xc:#2D0B15",
            "-fill", "none", "-stroke", "#D5B078", "-strokewidth", "2",
            "-draw", f"rectangle 48,48,{WIDTH - 48},{HEIGHT - 48}",
            "-stroke", "none",
            "-gravity", "Center",
            "-fill", "#E8CA96",
            "-pointsize", "44",
            "-annotate", "+0-24", caption,
            "-fill", "#EED8DA",
            "-pointsize", "26",
            "-annotate", "+0+42", subtitle,
            out_png
        ], check=True)
        return

    rel_img = scene["image"].lstrip("/")
    src_img = os.path.join(WWWROOT, rel_img)
    cmd = [
        "magick", src_img,
        "-auto-orient",
        "(", "+clone", "-resize", f"{WIDTH}x{HEIGHT}^", "-gravity", "center",
        "-extent", f"{WIDTH}x{HEIGHT}", "-blur", "0x24", "-modulate", "45,110,100", ")",
        "(", "-clone", "0", "-resize", f"{WIDTH}x{HEIGHT}", ")",
        "-delete", "0",
        "-gravity", "center", "-composite",
        "-fill", "rgba(24,5,11,0.68)",
        "-draw", f"rectangle 60,{HEIGHT - 135},{WIDTH - 60},{HEIGHT - 32}",
        "-gravity", "South",
        "-fill", "#E8CA96",
        "-pointsize", "30",
        "-annotate", "+0+68", caption,
    ]
    if subtitle:
        cmd.extend(["-fill", "#EED8DA", "-pointsize", "20", "-annotate", "+0+38", subtitle])
    cmd.append(out_png)
    subprocess.run(cmd, check=True)


def main() -> None:
    if not shutil.which("ffmpeg") or not shutil.which("magick"):
        raise RuntimeError("Both ffmpeg and magick (ImageMagick) are required.")

    with open(FILM_JSON, "r", encoding="utf-8") as f:
        film = json.load(f)

    scenes = film["scenes"]
    os.makedirs(EXPORTS_DIR, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        clip_paths = []
        total_duration = 0.0

        for idx, scene in enumerate(scenes):
            dur = float(scene.get("duration", 4.5))
            total_duration += dur
            frame_png = os.path.join(tmp, f"frame_{idx:03d}.png")
            clip_mp4 = os.path.join(tmp, f"clip_{idx:03d}.mp4")

            render_scene_frame(scene, frame_png)

            frames_count = int(dur * FPS)
            fade_out_start = max(0.0, dur - 0.5)
            vf = (
                f"zoompan=z='min(zoom+0.0008,1.06)':d={frames_count}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s={WIDTH}x{HEIGHT}:fps={FPS},"
                f"fade=t=in:st=0:d=0.45,fade=t=out:st={fade_out_start:.2f}:d=0.45"
            )
            subprocess.run([
                "ffmpeg", "-y", "-loop", "1", "-i", frame_png,
                "-vf", vf,
                "-t", f"{dur:.2f}",
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast",
                clip_mp4
            ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            clip_paths.append(clip_mp4)

        concat_txt = os.path.join(tmp, "concat.txt")
        with open(concat_txt, "w", encoding="utf-8") as cf:
            for cp in clip_paths:
                cf.write(f"file '{cp}'\n")

        audio_wav = os.path.join(tmp, "ambient.wav")
        custom_src = film.get("audio", {}).get("customSrc", "")
        custom_path = os.path.join(WWWROOT, custom_src.lstrip("/")) if custom_src else ""
        if custom_path and os.path.exists(custom_path):
            audio_input = custom_path
        else:
            generate_ambient_wav(audio_wav, total_duration)
            audio_input = audio_wav

        subprocess.run([
            "ffmpeg", "-y",
            "-f", "concat", "-safe", "0", "-i", concat_txt,
            "-i", audio_input,
            "-c:v", "copy", "-c:a", "aac", "-b:a", "128k",
            "-shortest", "-movflags", "+faststart",
            OUTPUT_MP4
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    print(f"Rendered {len(scenes)} scenes ({total_duration:.1f}s) -> {OUTPUT_MP4}")


if __name__ == "__main__":
    main()
