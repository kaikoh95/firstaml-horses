import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  classification,
  decodeDirectory,
  decodeHorse,
  display,
  draftFor,
  emptyDraft,
  extraDetails,
  payloadFor,
  validateDraft,
} from './domain.ts';

void test('classification respects the 400 kg boundary and leaves unknown values unknown', () => {
  assert.equal(classification(399.99), 'Pony');
  assert.equal(classification(400), 'Horse');
  assert.equal(classification(400.01), 'Horse');
  assert.equal(classification(0), 'Pony');
  assert.equal(classification(null), null);
});
void test('missing nested data is valid and zero is not mistaken for missing', () => {
  const minimal = decodeHorse({ id: 'a', name: 'Artax', profile: null });
  assert.equal(minimal.weight, null);
  assert.equal(display(minimal.weight), '-');
  const zero = decodeHorse({
    id: 'a',
    name: 'Zero',
    profile: { physical: { weight: 0, height: 0 } },
  });
  assert.equal(zero.weight, 0);
  assert.equal(display(zero.weight), '0');
  assert.equal(draftFor(zero).height, '0');
});
void test('malformed or missing numeric values are never used for classification', () => {
  for (const weight of ['400', -1, NaN, Infinity, {}, []]) {
    const horse = decodeHorse({ id: 'a', name: 'A', profile: { physical: { weight } } });
    assert.equal(horse.weight, null);
    assert.equal(horse.incomplete, true);
    assert.equal(classification(horse.weight), null);
  }
});
void test('invalid non-null favourite food is reported while an omitted or blank optional food is normal', () => {
  for (const favouriteFood of [123, false, {}, []]) {
    const horse = decodeHorse({ id: 'a', name: 'Willow', profile: { favouriteFood } });
    assert.equal(horse.favouriteFood, null);
    assert.equal(horse.incomplete, true);
  }
  for (const favouriteFood of [undefined, null, '', '   ']) {
    const horse = decodeHorse({ id: 'a', name: 'Willow', profile: { favouriteFood } });
    assert.equal(horse.favouriteFood, null);
    assert.equal(horse.incomplete, false);
  }
});
void test('bad list records and repeated IDs are reported while usable records remain', () => {
  const parsed = decodeDirectory([
    { id: 'a', name: 'A' },
    null,
    { name: 'No id' },
    { id: 'a', name: 'Duplicate' },
    { id: 'b', name: 'B' },
  ]);
  assert.deepEqual(
    parsed.horses.map((h) => h.id),
    ['a', 'b'],
  );
  assert.equal(parsed.rejected, 3);
  assert.throws(() => decodeDirectory({ horses: [] }), /invalid animal list/);
});
void test('validation requires a trimmed name, allows optional numeric zero and rejects invalid numbers', () => {
  assert.ok(validateDraft(emptyDraft()).name);
  assert.deepEqual(
    validateDraft({ name: ' A ', favouriteFood: '', weight: '0', height: '.5' }),
    {},
  );
  for (const text of ['-1', 'NaN', 'Infinity', '1e309', '0x10', '12 kg', '1,000'])
    assert.ok(validateDraft({ ...emptyDraft(), name: 'A', weight: text }).weight, text);
  assert.deepEqual(
    validateDraft({ ...emptyDraft(), name: 'A', weight: ' 399.99 ', height: '' }),
    {},
  );
});
void test('a name-only create has no invented optional values or ID', () => {
  assert.deepEqual(payloadFor({ ...emptyDraft(), name: '  New animal  ' }), { name: 'New animal' });
  assert.throws(() => payloadFor(emptyDraft()), /Correct the form/);
});
void test('edits preserve unknown top-level and nested fields, omit the ID and clear known fields explicitly', () => {
  const raw = {
    id: 'a',
    name: 'Before',
    metadata: { imported: true },
    profile: {
      favouriteFood: 'Carrot',
      owner: { team: 'North' },
      physical: { weight: 500, height: 200, measurementSource: 'vet' },
    },
  };
  const copy = structuredClone(raw),
    horse = decodeHorse(raw);
  const payload = payloadFor(
    { name: ' After ', favouriteFood: '', height: '', weight: '400' },
    horse,
  );
  assert.deepEqual(payload, {
    name: 'After',
    metadata: { imported: true },
    profile: {
      favouriteFood: null,
      owner: { team: 'North' },
      physical: { weight: 400, height: null, measurementSource: 'vet' },
    },
  });
  assert.deepEqual(raw, copy, 'Inputs stay unchanged');
  assert.deepEqual(extraDetails(horse), [
    ['metadata.imported', true],
    ['profile.owner.team', 'North'],
    ['profile.physical.measurementSource', 'vet'],
  ]);
});
void test('view formatting preserves ordinary falsy values and uses a dash only for missing values', () => {
  for (const value of [undefined, null, '', '   ']) assert.equal(display(value), '-');
  assert.equal(display(false), 'false');
  assert.equal(display(0), '0');
});
