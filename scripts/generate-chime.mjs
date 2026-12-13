// One-off generator for the interval-finished chime.
// Produces a short, soft two-note bell as 16-bit mono WAV so the asset is
// reproducible and does not depend on a downloaded file.
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const DURATION = 1.1;
const total = Math.floor(SAMPLE_RATE * DURATION);

/** Two partials per note give a bell-like timbre instead of a raw sine. */
const notes = [
  { freq: 880, start: 0.0, gain: 0.55 },
  { freq: 1318.5, start: 0.18, gain: 0.35 },
];

const samples = new Float64Array(total);

for (const note of notes) {
  const startIndex = Math.floor(note.start * SAMPLE_RATE);
  for (let i = startIndex; i < total; i++) {
    const t = (i - startIndex) / SAMPLE_RATE;
    // Fast attack, exponential decay.
    const attack = Math.min(1, t / 0.008);
    const decay = Math.exp(-t * 4.2);
    const envelope = attack * decay * note.gain;

    const fundamental = Math.sin(2 * Math.PI * note.freq * t);
    const second = 0.35 * Math.sin(2 * Math.PI * note.freq * 2 * t);
    const third = 0.12 * Math.sin(2 * Math.PI * note.freq * 3.01 * t);

    samples[i] += (fundamental + second + third) * envelope;
  }
}

// Normalize with a little headroom, then apply a short fade-out at the tail.
let peak = 0;
for (const value of samples) peak = Math.max(peak, Math.abs(value));
const scale = peak > 0 ? 0.82 / peak : 1;

const fadeSamples = Math.floor(SAMPLE_RATE * 0.05);
for (let i = 0; i < total; i++) {
  const fromEnd = total - 1 - i;
  const fade = fromEnd < fadeSamples ? fromEnd / fadeSamples : 1;
  samples[i] *= scale * fade;
}

const pcm = Buffer.alloc(total * 2);
for (let i = 0; i < total; i++) {
  const clamped = Math.max(-1, Math.min(1, samples[i]));
  pcm.writeInt16LE(Math.round(clamped * 32767), i * 2);
}

const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + pcm.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(1, 22); // mono
header.writeUInt32LE(SAMPLE_RATE, 24);
header.writeUInt32LE(SAMPLE_RATE * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(pcm.length, 40);

const outputDir = path.resolve('assets', 'sounds');
mkdirSync(outputDir, { recursive: true });
const outputPath = path.join(outputDir, 'chime.wav');
writeFileSync(outputPath, Buffer.concat([header, pcm]));
console.log(`Wrote ${outputPath} (${(header.length + pcm.length) / 1024 | 0} KB)`);
