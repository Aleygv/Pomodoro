"""Generate the Elden Ring completion sound.

The OLED theme has a soft chime and Cyberpunk a digital blip. Elden Ring gets a
low, warm bell — inharmonic partials with a slow decay, closer to a struck
temple bell than to a UI beep.

Run: python scripts/make-elden-sound.py
"""
import math
import struct
import wave

SAMPLE_RATE = 44100
OUT = "assets/sounds/chime-elden.wav"


def bell_partial(freq: float, start: float, length: float, gain: float, decay: float) -> list[float]:
    count = int(length * SAMPLE_RATE)
    out = []
    for index in range(count):
        t = index / SAMPLE_RATE
        # Short attack so the strike reads as a bell, not a synth pad.
        attack = min(1.0, t / 0.006)
        env = attack * math.exp(-t / decay)
        # Slight beating between two close partials gives the bell its warmth.
        tone = (
            math.sin(2 * math.pi * freq * t)
            + 0.55 * math.sin(2 * math.pi * freq * 1.004 * t)
        ) * 0.5
        out.append(tone * env * gain)
    return out


def mix(layers: list[tuple[int, list[float]]]) -> list[float]:
    total = max(offset + len(data) for offset, data in layers)
    buffer = [0.0] * total
    for offset, data in layers:
        for index, value in enumerate(data):
            buffer[offset + index] += value
    return buffer


def main() -> None:
    length = 2.2
    # Bell partials: fundamental, the characteristic minor-third partial, then
    # higher inharmonic overtones with progressively faster decay.
    layers: list[tuple[int, list[float]]] = [
        (0, bell_partial(196.0, 0.0, length, 0.42, 0.95)),
        (0, bell_partial(233.1, 0.0, length, 0.22, 0.75)),
        (0, bell_partial(392.0, 0.0, length, 0.16, 0.55)),
        (0, bell_partial(587.3, 0.0, length, 0.09, 0.38)),
        (0, bell_partial(784.0, 0.0, length, 0.05, 0.26)),
    ]

    samples = mix(layers)

    peak = max(abs(value) for value in samples) or 1.0
    normalised = [value / peak * 0.8 for value in samples]

    # Fade the tail to zero so the file never ends on a click.
    fade = int(0.25 * SAMPLE_RATE)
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
