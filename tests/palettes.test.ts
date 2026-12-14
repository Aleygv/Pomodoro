import assert from 'node:assert/strict';
import test from 'node:test';

import {
  THEME_IDS,
  availableThemes,
  isThemeId,
  palettes,
  resolvePalette,
} from '../src/theme/palettes.ts';

test('every registered theme id resolves to a palette', () => {
  for (const id of THEME_IDS) {
    const palette = palettes[id];
    assert.ok(palette, `missing palette for ${id}`);
    assert.equal(palette.id, id);
  }
});

test('theme ids are unique and palettes are all registered', () => {
  assert.equal(new Set(THEME_IDS).size, THEME_IDS.length);
  assert.equal(Object.keys(palettes).length, THEME_IDS.length);
});

test('isThemeId accepts known ids and rejects everything else', () => {
  for (const id of THEME_IDS) {
    assert.equal(isThemeId(id), true);
  }
  assert.equal(isThemeId('neon'), false);
  assert.equal(isThemeId(''), false);
  assert.equal(isThemeId(undefined), false);
  assert.equal(isThemeId(null), false);
  assert.equal(isThemeId(42), false);
});

test('every palette fills the required tokens', () => {
  for (const id of THEME_IDS) {
    const palette = palettes[id];
    assert.ok(palette.label.length > 0, `${id}: label`);
    assert.ok(palette.description.length > 0, `${id}: description`);
    assert.match(palette.background, /^(#[0-9A-F]{6}|rgba?\()/i, `${id}: background`);
    assert.match(palette.textPrimary, /^(#[0-9A-F]{6}|rgba?\()/i, `${id}: textPrimary`);
    assert.ok(palette.timerFontSize > 0, `${id}: timerFontSize`);
    assert.ok(palette.timerLineHeight >= palette.timerFontSize, `${id}: timerLineHeight`);
    assert.ok(palette.chamfer >= 0, `${id}: chamfer`);
    assert.ok(palette.glowOpacity >= 0 && palette.glowOpacity <= 1, `${id}: glowOpacity`);
    assert.ok(
      palette.completionSound === 'soft' || palette.completionSound === 'digital',
      `${id}: completionSound`
    );
  }
});

test('each completion sound maps to a bundled asset', () => {
  // Guards against a palette pointing at a file that was renamed or removed.
  const assets = new Set(['soft', 'digital']);
  for (const id of THEME_IDS) {
    assert.ok(assets.has(palettes[id].completionSound), `${id}: unknown sound`);
  }
});

test('hidden themes stay locked until the quiz is solved', () => {
  const locked = availableThemes([]);
  const unlocked = availableThemes(THEME_IDS as string[]);

  assert.ok(locked.length >= 1, 'at least one theme is always available');
  assert.ok(locked.every((palette) => !palette.hidden));
  assert.equal(unlocked.length, THEME_IDS.length);
  assert.ok(unlocked.some((palette) => palette.hidden));
  // Locked list is a prefix-preserving subset of the full list.
  assert.deepEqual(
    unlocked.filter((palette) => !palette.hidden).map((palette) => palette.id),
    locked.map((palette) => palette.id)
  );
});

test('unlocking one hidden theme does not unlock the others', () => {
  const unlocked = availableThemes(['cyberpunk']);
  const ids = unlocked.map((palette) => palette.id);

  assert.ok(ids.includes('cyberpunk'));
  assert.ok(!ids.includes('eldenring'));
  assert.ok(ids.includes('oled'));
});

test('the default theme is never hidden', () => {
  const first = availableThemes([])[0];
  assert.equal(first.id, 'oled');
});

test('a locked hidden theme never renders, whatever the settings say', () => {
  // The persisted id can say "cyberpunk" (stale row, hand-edited backup), but
  // without an unlock entry the app must still paint the default palette.
  assert.equal(resolvePalette('cyberpunk', []).id, 'oled');
  assert.equal(resolvePalette('cyberpunk', ['cyberpunk']).id, 'cyberpunk');
  // Unlocking Elden Ring must not paint Cyberpunk.
  assert.equal(resolvePalette('cyberpunk', ['eldenring']).id, 'oled');
});

test('unlocked and visible themes resolve to themselves', () => {
  for (const id of THEME_IDS) {
    const palette = palettes[id];
    assert.equal(resolvePalette(id, [id]).id, id);
  }
});

test('unknown or missing ids fall back to the default palette', () => {
  for (const value of ['neon', '', null, undefined, 42, {}]) {
    assert.equal(resolvePalette(value, THEME_IDS as string[]).id, 'oled');
  }
});
