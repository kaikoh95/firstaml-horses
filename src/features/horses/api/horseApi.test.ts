import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { ApiError, createHorseApi } from './horseApi.ts';

const calls: Array<{ method: string; path: string; body: unknown }> = [];

async function handleRequest(req: IncomingMessage, res: ServerResponse) {
  let text = '';
  for await (const chunk of req) text += chunk;
  calls.push({ method: req.method!, path: req.url!, body: text ? JSON.parse(text) : null });
  const reply = (value: unknown, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(value));
  };
  if (req.url === '/horse/slow') {
    setTimeout(() => reply({ id: 'slow', name: 'Slow' }), 250);
    return;
  }
  if (req.url === '/horse/failed') {
    reply({ error: 'unavailable' }, 503);
    return;
  }
  if (req.url === '/horse/mismatch') {
    reply({ id: 'different', name: 'Wrong animal' });
    return;
  }
  if (req.url === '/horse/malformed') {
    res.writeHead(200);
    res.end('not json');
    return;
  }
  if (req.url === '/horse/invalid-update' && req.method === 'PUT') {
    reply({});
    return;
  }
  if (req.method === 'PUT' && req.url === '/horse') {
    reply('created-id');
    return;
  }
  if (req.method === 'PUT') {
    reply({ id: 'a', ...(text ? JSON.parse(text) : {}) });
    return;
  }
  if (req.url === '/horse') {
    reply([{ id: 'a', name: 'A', profile: null }]);
    return;
  }
  reply({ id: 'a', name: 'A', profile: { physical: { weight: 400 } } });
}

const server = createServer((req, res) => {
  void handleRequest(req, res).catch((error: unknown) => {
    res.destroy(error instanceof Error ? error : new Error('Test API handler failed.'));
  });
});
let base: string;
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + (server.address() as { port: number }).port;
});
after(async () => {
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});
void test('API uses the documented PUT methods and handles JSON-string create IDs', async () => {
  const api = createHorseApi(base);
  assert.equal((await api.list()).horses.length, 1);
  assert.equal((await api.get('a')).weight, 400);
  assert.equal(await api.create({ name: 'New' }), 'created-id');
  assert.equal((await api.update('a', { name: 'Updated' })).name, 'Updated');
  assert.deepEqual(
    calls.slice(-2).map((c) => [c.method, c.path]),
    [
      ['PUT', '/horse'],
      ['PUT', '/horse/a'],
    ],
  );
  assert.deepEqual(calls.at(-1)?.body, { name: 'Updated' });
});
void test('read failures are clear and never automatically retried', async () => {
  const beforeCount = calls.length;
  await assert.rejects(
    createHorseApi(base).get('failed'),
    (error: unknown) => error instanceof ApiError && error.status === 503 && !error.uncertainWrite,
  );
  assert.equal(calls.length, beforeCount + 1);
  await assert.rejects(createHorseApi(base).get('malformed'), /unreadable response/);
  await assert.rejects(createHorseApi(base).get('mismatch'), /different animal/);
});
void test('write failures distinguish uncertainty, while read timeouts can be retried safely', async () => {
  await assert.rejects(
    createHorseApi(base).update('failed', { name: 'A' }),
    (error: unknown) => error instanceof ApiError && error.uncertainWrite,
  );
  await assert.rejects(createHorseApi(base, 30).get('slow'), /too long/);
});
void test('selection cancellation aborts an outstanding detail request', async () => {
  const controller = new AbortController();
  const promise = createHorseApi(base).get('slow', controller.signal);
  controller.abort();
  await assert.rejects(
    promise,
    (error: unknown) => error instanceof Error && error.name === 'AbortError',
  );
});

void test('a malformed successful update remains an uncertain write', async () => {
  await assert.rejects(
    createHorseApi(base).update('invalid-update', { name: 'A' }),
    (error: unknown) => error instanceof ApiError && error.uncertainWrite,
  );
});
