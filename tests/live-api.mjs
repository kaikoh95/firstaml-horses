import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHorseApi } from '../src/features/horses/api/horseApi.ts';
import { payloadFor } from '../src/features/horses/api/horseMapper.ts';
import { emptyDraft } from '../src/features/horses/model/horseForm.ts';
import { classification } from '../src/features/horses/model/horse.ts';

// Start a disposable copy; never write acceptance-test data to a user's API.
const image = process.env.HORSE_API_IMAGE || 'firstaml/horse-test:arm64',
  name = 'firstaml-horse-contract-' + Date.now();
let created = false;
try {
  execFileSync(
    'docker',
    [
      'run',
      '--detach',
      '--name',
      name,
      '--label',
      'firstaml.contract-test=true',
      '--publish',
      '127.0.0.1::3016',
      image,
    ],
    { stdio: 'pipe' },
  );
  created = true;
  const info = JSON.parse(execFileSync('docker', ['inspect', name], { encoding: 'utf8' }))[0],
    binding = info.NetworkSettings.Ports['3016/tcp'][0];
  assert.equal(binding.HostIp, '127.0.0.1');
  const api = createHorseApi('http://127.0.0.1:' + binding.HostPort);
  let original;
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      original = await api.list();
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  assert.ok(original, 'API starts');
  const id = await api.create(payloadFor({ ...emptyDraft(), name: 'Acceptance animal' }));
  assert.equal(typeof id, 'string');
  const minimal = await api.get(id);
  assert.equal(minimal.name, 'Acceptance animal');
  assert.equal(minimal.weight, null);
  assert.equal(classification(minimal.weight), null);
  assert.equal(minimal.raw.profile, null);
  const updated = await api.update(
    id,
    payloadFor(
      { name: 'Acceptance updated', favouriteFood: 'Carrots', height: '0', weight: '400' },
      minimal,
    ),
  );
  assert.equal(updated.weight, 400);
  assert.equal(updated.height, 0);
  assert.equal(classification(updated.weight), 'Horse');
  const cleared = await api.update(
    id,
    payloadFor({ name: 'Acceptance updated', favouriteFood: '', height: '', weight: '' }, updated),
  );
  assert.equal(cleared.weight, null);
  assert.equal(cleared.favouriteFood, null);
  assert.equal((await api.list()).horses.length, original.horses.length + 1);
  console.log(
    'PASS real supplied Docker API: list/detail, JSON-string create ID, name-only/null profile, PUT update, 400 kg threshold, zero and clearing optional fields. Disposable container removed.',
  );
} finally {
  if (created) execFileSync('docker', ['rm', '--force', name], { stdio: 'ignore' });
}
