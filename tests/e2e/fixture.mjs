import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test as base, expect } from '@playwright/test';

const root = fileURLToPath(new URL('../../', import.meta.url));

async function startEnvironment(port) {
  const makeHorses = () =>
    Array.from({ length: 14 }, (_, i) => ({
      id: 'horse-' + (i + 1),
      name: 'Horse ' + (i + 1),
      metadata: { imported: true },
      profile: {
        favouriteFood: i ? 'Carrots' : null,
        owner: { team: 'North' },
        physical: {
          height: i ? 180 : null,
          weight: i === 0 ? 399.99 : 400,
          measurementSource: 'vet',
        },
      },
    }));
  const initialState = () => ({
    horses: makeHorses(),
    creates: 0,
    updates: [],
    detailsStarted: [],
    failNextUpdate: false,
    failNewestDetail: false,
    failList: false,
    loseCreateResponse: false,
    delays: {},
  });
  const state = initialState();
  const timers = new Set();
  const backend = createServer(async (req, res) => {
    let text = '';
    for await (const chunk of req) text += chunk;
    const reply = (value, status = 200) => {
      if (!res.destroyed) {
        res.writeHead(status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(value));
      }
    };
    if (req.url === '/horse' && req.method === 'GET') {
      reply(state.failList ? { error: 'offline' } : state.horses, state.failList ? 503 : 200);
      return;
    }
    if (req.url === '/horse' && req.method === 'PUT') {
      const payload = JSON.parse(text),
        id = 'horse-' + (state.horses.length + 1);
      state.horses.push({ id, ...payload, profile: payload.profile ?? null });
      state.creates++;
      if (state.loseCreateResponse) {
        res.destroy();
        return;
      }
      reply(id);
      return;
    }
    const id = decodeURIComponent(req.url.slice('/horse/'.length)),
      index = state.horses.findIndex((h) => h.id === id);
    if (index < 0) {
      reply({ error: 'not found' }, 404);
      return;
    }
    if (req.method === 'PUT') {
      state.updates.push({ id, payload: JSON.parse(text) });
      if (state.failNextUpdate) {
        state.failNextUpdate = false;
        reply({ error: 'unavailable' }, 503);
        return;
      }
      state.horses[index] = { id, ...JSON.parse(text) };
      reply(state.horses[index]);
      return;
    }
    state.detailsStarted.push(id);
    if (state.failNewestDetail && id === 'horse-' + state.horses.length) {
      reply({ error: 'temporarily unavailable' }, 503);
      return;
    }
    const snapshot = structuredClone(state.horses[index]),
      delay = state.delays[id] || 0;
    if (delay) {
      const timer = setTimeout(() => {
        timers.delete(timer);
        reply(snapshot);
      }, delay);
      timers.add(timer);
    } else reply(snapshot);
  });

  await new Promise((resolve) => backend.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${port}`;
  const apiOrigin = `http://127.0.0.1:${backend.address().port}`;
  let output = '';
  const vite = spawn(
    process.execPath,
    [
      'node_modules/vite/bin/vite.js',
      'preview',
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
    ],
    {
      cwd: root,
      env: { ...process.env, HORSE_API_TARGET: apiOrigin },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  for (const stream of [vite.stdout, vite.stderr]) {
    stream.on('data', (chunk) => {
      output = (output + chunk).slice(-4000);
    });
  }
  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    if (vite.exitCode === null && vite.signalCode === null) {
      const exited = new Promise((resolve) => vite.once('exit', resolve));
      vite.kill('SIGTERM');
      await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 1000))]);
      if (vite.exitCode === null && vite.signalCode === null) vite.kill('SIGKILL');
    }
    for (const timer of timers) clearTimeout(timer);
    const stopped = new Promise((resolve) => backend.close(resolve));
    backend.closeAllConnections();
    await stopped;
  };
  try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        ready = (await fetch(origin)).ok;
      } catch {}
      if (ready) break;
      if (vite.exitCode !== null) throw Error(output);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (!ready) throw Error('Preview failed to start: ' + output);
    return {
      origin,
      state,
      reset() {
        for (const timer of timers) clearTimeout(timer);
        timers.clear();
        Object.assign(state, initialState());
      },
      close,
    };
  } catch (error) {
    await close();
    throw error;
  }
}

export const test = base.extend({
  environment: [
    async ({}, use, workerInfo) => {
      const environment = await startEnvironment(5195 + workerInfo.workerIndex);
      try {
        await use(environment);
      } finally {
        await environment.close();
      }
    },
    { scope: 'worker' },
  ],
  state: [
    async ({ environment }, use) => {
      environment.reset();
      await use(environment.state);
    },
    { auto: true },
  ],
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await use(page);
    expect(errors, 'No unhandled browser errors').toEqual([]);
  },
});

export { expect };
