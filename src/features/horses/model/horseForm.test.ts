import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyDraft, validateDraft } from './horseForm.ts';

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
