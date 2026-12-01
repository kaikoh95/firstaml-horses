import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classification } from './horse.ts';

void test('classification respects the 400 kg boundary and leaves unknown values unknown', () => {
  assert.equal(classification(399.99), 'Pony');
  assert.equal(classification(400), 'Horse');
  assert.equal(classification(400.01), 'Horse');
  assert.equal(classification(0), 'Pony');
  assert.equal(classification(null), null);
});
