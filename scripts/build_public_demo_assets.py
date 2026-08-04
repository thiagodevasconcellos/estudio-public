from __future__ import annotations

import json
import math
import wave
from array import array
from datetime import datetime, timezone
from pathlib import Path

SAMPLE_RATE = 44_100
DURATION_SECONDS = 18.0
BPM = 120
ROOT_NAME = "guest-demo"
SESSION_SLUG = "public-demo-synthetic-session"
TRACK_TITLE = "Synthetic Pulse Session"
ARTIST_NAME = "Estudio Public Demo"
ALBUM_NAME = "Synthetic Demo Library"
PROJECT_ROOT = Path(__file__).resolve().parents[1]
LIBRARY_ROOT = PROJECT_ROOT / "public" / "library" / ROOT_NAME / SESSION_SLUG

STEM_SPECS = {
    "vocals": {"frequency": 330.0, "amplitude": 0.22, "vibrato_hz": 5.5, "vibrato_depth": 0.03},
    "bass": {"frequency": 55.0, "amplitude": 0.26, "vibrato_hz": 0.0, "vibrato_depth": 0.0},
    "drums": {"frequency": 82.0, "amplitude": 0.32, "vibrato_hz": 0.0, "vibrato_depth": 0.0},
    "guitars": {"frequency": 220.0, "amplitude": 0.18, "vibrato_hz": 0.0, "vibrato_depth": 0.0},
    "keys": {"frequency": 440.0, "amplitude": 0.14, "vibrato_hz": 0.0, "vibrato_depth": 0.0},
    "other": {"frequency": 660.0, "amplitude": 0.1, "vibrato_hz": 0.0, "vibrato_depth": 0.0},
}


def ensure_directory(path: Path) -> None:
    path.mkdir(parents=True, exist_ok=True)


def clamp_sample(value: float) -> int:
    return max(-32767, min(32767, int(round(value * 32767))))


def build_stem_signal(role: str, frequency: float, amplitude: float, vibrato_hz: float, vibrato_depth: float) -> list[float]:
    total_frames = int(SAMPLE_RATE * DURATION_SECONDS)
    beat_frames = int(SAMPLE_RATE * (60.0 / BPM))
    signal: list[float] = []

    for frame_index in range(total_frames):
        t = frame_index / SAMPLE_RATE
        beat_position = (frame_index % beat_frames) / beat_frames
        phrase_gate = 1.0 if math.sin((2 * math.pi * t) / 4.0) > -0.2 else 0.55
        tremolo = 0.82 + 0.18 * math.sin((2 * math.pi * t) / 2.0)

        if role == "drums":
            burst = math.exp(-12.0 * beat_position)
            tone = math.sin(2 * math.pi * frequency * t) * 0.7 + math.sin(2 * math.pi * 2 * frequency * t) * 0.3
            sample = amplitude * burst * tone
        elif role == "bass":
            pulse = 0.55 + 0.45 * math.exp(-6.0 * beat_position)
            sample = amplitude * pulse * math.sin(2 * math.pi * frequency * t)
        elif role == "guitars":
            sample = amplitude * tremolo * (
                0.65 * math.sin(2 * math.pi * frequency * t)
                + 0.35 * math.sin(2 * math.pi * frequency * 2 * t)
            )
        elif role == "keys":
            sample = amplitude * (
                0.7 * math.sin(2 * math.pi * frequency * t)
                + 0.2 * math.sin(2 * math.pi * frequency * 1.5 * t)
                + 0.1 * math.sin(2 * math.pi * frequency * 2.5 * t)
            )
        elif role == "other":
            sample = amplitude * 0.6 * math.sin(2 * math.pi * frequency * t + math.sin(t * 1.7) * 0.4)
        else:
            vibrato = 1.0 + vibrato_depth * math.sin(2 * math.pi * vibrato_hz * t)
            sample = amplitude * phrase_gate * math.sin(2 * math.pi * frequency * vibrato * t)

        signal.append(sample)

    return signal


def build_metronome_signal() -> list[float]:
    total_frames = int(SAMPLE_RATE * DURATION_SECONDS)
    beat_frames = int(SAMPLE_RATE * (60.0 / BPM))
    click_length = int(SAMPLE_RATE * 0.03)
    signal = [0.0] * total_frames

    for beat_start in range(0, total_frames, beat_frames):
        for offset in range(click_length):
            frame_index = beat_start + offset
            if frame_index >= total_frames:
                break
            decay = math.exp(-18.0 * offset / max(1, click_length))
            tone = math.sin(2 * math.pi * 1200.0 * (frame_index / SAMPLE_RATE))
            signal[frame_index] = 0.4 * decay * tone

    return signal


def write_wave_file(path: Path, signal: list[float]) -> None:
    ensure_directory(path.parent)
    pcm = array("h")
    for sample in signal:
        clamped = clamp_sample(sample)
        pcm.append(clamped)
        pcm.append(clamped)

    with wave.open(str(path), "wb") as wav_file:
        wav_file.setnchannels(2)
        wav_file.setsampwidth(2)
        wav_file.setframerate(SAMPLE_RATE)
        wav_file.writeframes(pcm.tobytes())


def build_cover_svg() -> str:
    return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" role="img" aria-labelledby="title desc">
  <title>Estudio public demo cover</title>
  <desc>Abstract cover art generated for the public demo library.</desc>
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="55%" stop-color="#1d4ed8" />
      <stop offset="100%" stop-color="#f97316" />
    </linearGradient>
  </defs>
  <rect width="640" height="640" fill="url(#bg)" />
  <circle cx="188" cy="192" r="108" fill="#f8fafc" fill-opacity="0.12" />
  <circle cx="466" cy="412" r="132" fill="#f8fafc" fill-opacity="0.12" />
  <path d="M104 432c72-116 156-174 252-174 62 0 122 24 180 72" fill="none" stroke="#f8fafc" stroke-width="18" stroke-linecap="round" />
  <path d="M104 476c92-80 178-120 258-120 74 0 142 20 176 40" fill="none" stroke="#fb7185" stroke-width="10" stroke-linecap="round" />
  <text x="64" y="108" fill="#f8fafc" font-family="'Space Grotesk', sans-serif" font-size="42" font-weight="700">ESTUDIO</text>
  <text x="64" y="150" fill="#dbeafe" font-family="'IBM Plex Mono', monospace" font-size="18">PUBLIC DEMO / SYNTHETIC SESSION</text>
</svg>
"""


def build_manifest() -> dict:
    timestamp = datetime.now(timezone.utc).isoformat()
    session_path = f"library/{ROOT_NAME}/{SESSION_SLUG}"

    return {
        "generatedAt": timestamp,
        "root": ROOT_NAME,
        "windowHours": 0,
        "requiredStems": ["vocals", "bass", "drums", "guitars", "keys"],
        "extraStems": ["other"],
        "sessions": [
            {
                "videoId": "",
                "watchedAt": timestamp,
                "watchTitle": f"{ARTIST_NAME} - {TRACK_TITLE}",
                "trackId": f"public-demo:{ROOT_NAME}:{SESSION_SLUG}",
                "trackTitle": TRACK_TITLE,
                "slug": SESSION_SLUG,
                "artist": ARTIST_NAME,
                "album": ALBUM_NAME,
                "artworkPath": f"{session_path}/artwork/cover.svg",
                "year": 2026,
                "bpm": BPM,
                "key": "A minor",
                "durationSeconds": DURATION_SECONDS,
                "availableStems": ["bass", "drums", "guitars", "keys", "other", "vocals"],
                "requestedStems": ["vocals", "bass", "drums", "guitars", "keys", "other"],
                "files": {
                    "original": f"{session_path}/original/original.wav",
                    "stems": {
                        "drums": f"{session_path}/stems/drums.wav",
                        "bass": f"{session_path}/stems/bass.wav",
                        "other": f"{session_path}/stems/other.wav",
                        "vocals": f"{session_path}/stems/vocals.wav",
                        "guitars": f"{session_path}/stems/guitars.wav",
                        "keys": f"{session_path}/stems/keys.wav",
                    },
                    "metronome": {
                        "metronome": f"{session_path}/metronome/metronome.wav",
                    },
                    "analysis": {},
                },
                "source": "synthetic-public-demo",
            }
        ],
    }


def main() -> None:
    stems_root = LIBRARY_ROOT / "stems"
    original_root = LIBRARY_ROOT / "original"
    metronome_root = LIBRARY_ROOT / "metronome"
    artwork_root = LIBRARY_ROOT / "artwork"
    manifest_root = PROJECT_ROOT / "public" / "library" / ROOT_NAME

    ensure_directory(stems_root)
    ensure_directory(original_root)
    ensure_directory(metronome_root)
    ensure_directory(artwork_root)
    ensure_directory(manifest_root)

    stem_signals: dict[str, list[float]] = {}
    for role, spec in STEM_SPECS.items():
        signal = build_stem_signal(role=role, **spec)
        stem_signals[role] = signal
        write_wave_file(stems_root / f"{role}.wav", signal)

    metronome_signal = build_metronome_signal()
    write_wave_file(metronome_root / "metronome.wav", metronome_signal)

    original_signal = []
    total_frames = int(SAMPLE_RATE * DURATION_SECONDS)
    for frame_index in range(total_frames):
        mix = sum(signal[frame_index] for signal in stem_signals.values()) / max(1, len(stem_signals))
        original_signal.append(mix * 0.92)
    write_wave_file(original_root / "original.wav", original_signal)

    (artwork_root / "cover.svg").write_text(build_cover_svg(), encoding="utf8")

    manifest = build_manifest()
    manifest_path = manifest_root / "manifest.json"
    manifest_path.write_text(f"{json.dumps(manifest, indent=2)}\n", encoding="utf8")


if __name__ == "__main__":
    main()
