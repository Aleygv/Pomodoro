import assert from 'node:assert/strict';
import test from 'node:test';

import {
  normalizeHexColor,
  isValidHexColor,
  readableTextColor,
  withAlpha,
} from '../src/theme/index.ts';

test('hex normalization expands short form', () => {
  assert.equal(normalizeHexColor('#abc'), '#AABBCC');
  assert.equal(normalizeHexColor('abc'), '#AABBCC');
  assert.equal(normalizeHexColor('#ff6b4a'), '#FF6B4A');
});

test('hex validation rejects malformed values', () => {
  assert.equal(isValidHexColor('#FF6B4A'), true);
  assert.equal(isValidHexColor('#abc'), true);
  assert.equal(isValidHexColor('#GGGGGG'), false);
  assert.equal(isValidHexColor('FF6B4A'), false);
  assert.equal(isValidHexColor('#FF6B4'), false);
});

test('alpha is applied to hex colors', () => {
  assert.equal(withAlpha('#FF0000', 0.5), 'rgba(255, 0, 0, 0.5)');
  assert.equal(withAlpha('#000000', 2), 'rgba(0, 0, 0, 1)');
  assert.equal(withAlpha('#000000', -1), 'rgba(0, 0, 0, 0)');
});

test('text color flips on light backgrounds', () => {
  assert.equal(readableTextColor('#FFFFFF'), '#08080A');
  assert.equal(readableTextColor('#F2E14C'), '#08080A');
  assert.equal(readableTextColor('#000000'), '#F5F5F7');
  assert.equal(readableTextColor('#818CF8'), '#F5F5F7');
});
