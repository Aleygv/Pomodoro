import assert from 'node:assert/strict';
import test from 'node:test';

import { averageColorFromBlurhash, decode83 } from '../src/lib/blurhash.ts';
import {
  LIGHT_SURFACE_THRESHOLD,
  luminanceAfterBlackScrim,
  relativeLuminance,
  resolveSurface,
} from '../src/theme/contrast.ts';

const ALPHABET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~';

/** Encodes an integer as base83, the inverse of decode83. */
function encode83(value: number, length: number): string {
  let result = '';
  let rest = value;
  for (let index = 0; index < length; index += 1) {
    result = ALPHABET[rest % 83] + result;
    rest = Math.floor(rest / 83);
  }
  return result;
}

/** Builds a valid 1×1 BlurHash for a colour, mirroring the reference encoder. */
function blurhashForColor(r: number, g: number, b: number): string {
  const sizeFlag = encode83(0, 1); // numX = 1, numY = 1
  const dc = (r << 16) + (g << 8) + b;
  return sizeFlag + encode83(dc, 4) + encode83(0, 1);
}

test('decode83 decodes base83 digits', () => {
  assert.equal(decode83('0'), 0);
  assert.equal(decode83('1'), 1);
  assert.equal(decode83('A'), 10);
  assert.equal(decode83('10'), 83);
  assert.equal(decode83('00'), 0);
});

test('decode83 rejects characters outside the alphabet', () => {
  assert.throws(() => decode83('!'), /Invalid BlurHash/);
});

test('a 1x1 blurhash decodes to the average colour', () => {
  const white = averageColorFromBlurhash(blurhashForColor(255, 255, 255));
  assert.deepEqual(white, { r: 255, g: 255, b: 255 });

  const black = averageColorFromBlurhash(blurhashForColor(0, 0, 0));
  assert.deepEqual(black, { r: 0, g: 0, b: 0 });

  const orange = averageColorFromBlurhash(blurhashForColor(255, 107, 74));
  assert.deepEqual(orange, { r: 255, g: 107, b: 74 });
});

test('hashes with more components are rejected', () => {
  // sizeFlag 1 => numX = 2, numY = 1
  const multi = encode83(1, 1) + encode83(0, 4) + encode83(0, 4);
  assert.equal(averageColorFromBlurhash(multi), null);
});

test('malformed hashes are rejected instead of throwing', () => {
  assert.equal(averageColorFromBlurhash(''), null);
  assert.equal(averageColorFromBlurhash('abc'), null);
  assert.equal(averageColorFromBlurhash('!!!!!!'), null);
});

test('relative luminance follows WCAG extremes', () => {
  assert.equal(relativeLuminance({ r: 0, g: 0, b: 0 }), 0);
  assert.equal(relativeLuminance({ r: 255, g: 255, b: 255 }), 1);
  const mid = relativeLuminance({ r: 128, g: 128, b: 128 });
  assert.ok(mid > 0.2 && mid < 0.3);
});

test('a black scrim darkens the surface monotonically', () => {
  const luminance = relativeLuminance({ r: 255, g: 255, b: 255 });
  const at40 = luminanceAfterBlackScrim(luminance, 0.4);
  const at65 = luminanceAfterBlackScrim(luminance, 0.65);
  const at90 = luminanceAfterBlackScrim(luminance, 0.9);

  assert.ok(at40 > at65);
  assert.ok(at65 > at90);
  assert.ok(at90 > 0);
  // 90% black over white is roughly 10% grey.
  assert.ok(at90 < 0.02);
});

test('no photo means a black surface with light text', () => {
  const surface = resolveSurface(undefined, 0.65);
  assert.equal(surface.tone, 'on-dark');
  assert.equal(surface.scrimOpacity, 1);
});

test('an unmeasured photo keeps the user scrim and light text', () => {
  const surface = resolveSurface(null, 0.65);
  assert.equal(surface.tone, 'on-dark');
  assert.equal(surface.scrimOpacity, 0.65);
});

test('a bright photo at low overlay switches to dark text', () => {
  const white = relativeLuminance({ r: 255, g: 255, b: 255 });
  const surface = resolveSurface(white, 0.4);

  assert.equal(surface.tone, 'on-light');
  // The photo is left visible: the user's overlay is not increased.
  assert.equal(surface.scrimOpacity, 0.4);
  assert.equal(surface.textPrimary, '#0A0A0C');
});

test('a bright photo at a high overlay keeps light text', () => {
  const white = relativeLuminance({ r: 255, g: 255, b: 255 });
  const surface = resolveSurface(white, 0.85);

  assert.equal(surface.tone, 'on-dark');
  assert.equal(surface.scrimOpacity, 0.85);
});

test('a mid-tone photo gets just enough extra scrim', () => {
  const white = relativeLuminance({ r: 255, g: 255, b: 255 });
  // 45% scrim over white lands in the ambiguous band: not light enough for dark
  // text, too light for comfortable white text.
  const surface = resolveSurface(white, 0.45);

  assert.equal(surface.tone, 'on-dark');
  assert.ok(surface.scrimOpacity > 0.45, 'scrim should be raised');
  const effective = luminanceAfterBlackScrim(white, surface.scrimOpacity);
  assert.ok(effective <= 0.23, `effective luminance ${effective} should be dark`);
});

test('the dark tone is chosen only above the threshold', () => {
  const bright = relativeLuminance({ r: 255, g: 255, b: 255 });
  const dark = relativeLuminance({ r: 0, g: 0, b: 0 });

  assert.ok(luminanceAfterBlackScrim(bright, 0.4) >= LIGHT_SURFACE_THRESHOLD);
  assert.equal(resolveSurface(bright, 0.4).tone, 'on-light');
  assert.equal(resolveSurface(dark, 0.4).tone, 'on-dark');
});
