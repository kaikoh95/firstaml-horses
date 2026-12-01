import assert from 'node:assert/strict';
import { test } from 'node:test';
import { display } from './horsePresentation.ts';

void test('view formatting preserves ordinary falsy values and uses a dash only for missing values', () => {
  for (const value of [undefined, null, '', '   ']) assert.equal(display(value), '-');
  assert.equal(display(false), 'false');
  assert.equal(display(0), '0');
});
