"""Generate the Cyberpunk completion sound.

The OLED theme uses the soft `chime.wav`. Night City needs something else: a
short digital confirmation — two square-wave blips a fifth apart with a low sub
thump underneath, the way a terminal acknowledges a command.

Run: python scripts/make-cyber-sound.py
"""
import math
import struct
import wave

SAMPLE_RATE = 44100
OUT = "assets/sounds/chime-cyber.wav"


def square(freq: float, t: float, duty: float = 0.5) -> float:
    """Naive square wave — deliberately harsh, that is the point."""
    phase = (t * freq) % 1.0
    return 1.0 if phase < duty else -1.0


def envelope(t: float, attack: float, decay: float) -> float:
    if t < attack:
        return t / attack
    return math.exp(-(t - attack) / decay)


def blip(freq: float, start: float, length: float, gain: float) -> list[float]:
    """One short tone, rendered into a buffer of `length` seconds."""
    count = int(length * SAMPLE_RATE)
    out = []
    for index in range(count):
        t = index / SAMPLE_RATE
        env = envelope(t, 0.004, 0.10)
        # Slight downward pitch bend gives it a "system" character.
        bent = freq * (1.0 + 0.06 * math.exp(-t / 0.03))
        tone = square(bent, t) * 0.6 + math.sin(2 * math.pi * bent * t) * 0.4
        out.append(tone * env * gain)
    return out


def sub_thump(start: float, length: float, gain: float) -> list[float]:
    count = int(length * SAMPLE_RATE)
    out = []
    for index in range(count):
        t = index / SAMPLE_RATE
        env = math.exp(-t / 0.07)
        out.append(math.sin(2 * math.pi * 62 * t) * env * gain)
    return out


def mix(*layers: tuple[int, list[float]]) -> list[float]:
    """Sum layers, each placed at a sample offset."""
    total = max(offset + len(data) for offset, data in layers)
    buffer = [0.0] * total
    for offset, data in layers:
        for index, value in enumerate(data):
            buffer[offset + index] += value
    return buffer


def main() -> None:
    # Two blips: A5 then E6 (a fifth up), the second slightly quieter.
    first = blip(880.0, 0.0, 0.16, 0.30)
    second = blip(1318.5, 0.11, 0.22, 0.24)
    thump = sub_thump(0.0, 0.20, 0.22)

    samples = mix((0, first), (int(0.11 * SAMPLE_RATE), second), (0, thump))

    # Soft clip, then a short fade-out so the file never ends on a click.
    peak = max(abs(value) for value in samples) or 1.0
    normalised = [value / peak * 0.85 for value in samples]
    fade = int(0.05 * SAMPLE_RATE)
    for index in range(fade):
        normalised[len(normalised) - fade + index] *= 1.0 - index / fade

    frames = b"".join(
        struct.pack("<h", max(-32768, min(32767, int(value * 32767))))
        for value in normalised
    )

    with wave.open(OUT, "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(SAMPLE_RATE)
        handle.writeframes(frames)

    print(f"wrote {OUT}: {len(normalised) / SAMPLE_RATE:.2f} s")


if __name__ == "__main__":
    main()
