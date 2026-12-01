import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url)),
  port = Number(process.env.HORSE_BROWSER_PORT || 5195),
  origin = 'http://127.0.0.1:' + port;
const horses = Array.from({ length: 14 }, (_, i) => ({
  id: 'horse-' + (i + 1),
  name: 'Horse ' + (i + 1),
  metadata: { imported: true },
  profile: {
    favouriteFood: i ? 'Carrots' : null,
    owner: { team: 'North' },
    physical: { height: i ? 180 : null, weight: i === 0 ? 399.99 : 400, measurementSource: 'vet' },
  },
}));
const state = {
  horses,
  creates: 0,
  updates: [],
  detailsStarted: [],
  failNextUpdate: false,
  failNewestDetail: false,
  failList: false,
  loseCreateResponse: false,
  delays: {},
};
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
const apiOrigin = 'http://127.0.0.1:' + backend.address().port;
let viteLog = '';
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
for (const stream of [vite.stdout, vite.stderr])
  stream.on('data', (chunk) => {
    viteLog = (viteLog + chunk).slice(-6000);
  });
let browser;
try {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      if ((await fetch(origin)).ok) break;
    } catch {}
    if (vite.exitCode !== null) throw Error(viteLog);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : existsSync(macChrome)
        ? { executablePath: macChrome }
        : {}),
  });
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } }),
    errors = [];
  p.on('pageerror', (error) => errors.push(error.message));
  await p.goto(origin);
  await p.getByRole('button', { name: 'Horse 1', exact: true }).waitFor();
  assert.equal(
    await p.locator('.animal-table tbody tr').count(),
    10,
    'At most 10 rows are rendered',
  );
  await p.getByRole('button', { name: 'Next page', exact: true }).click();
  assert.equal(await p.locator('.animal-table tbody tr').count(), 4);
  await p.getByRole('button', { name: 'Previous page', exact: true }).click();
  const details = p.getByRole('region', { name: 'Animal details', exact: true });
  const formDialog = p.getByRole('dialog', { name: /^(Add|Edit) animal$/ });
  await p.getByRole('button', { name: 'Horse 1', exact: true }).click();
  await details.getByRole('heading', { name: 'Horse 1', exact: true }).waitFor();
  assert.match(await details.innerText(), /Pony/);
  assert.match(await details.innerText(), /399.99/);
  const addButton = p.locator('.add-button');
  const workspaceBounds = () =>
    p.locator('.workspace').evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    });
  const beforeAdd = await workspaceBounds();
  const detailRequestsBeforeAdd = state.detailsStarted.length;
  await addButton.click();
  await formDialog.waitFor();
  assert.deepEqual(await workspaceBounds(), beforeAdd, 'Opening Add keeps the register in place');
  assert.match(await details.innerText(), /Horse 1/);
  assert.equal(
    await formDialog
      .getByRole('textbox', { name: /^Name/ })
      .evaluate((input) => input === document.activeElement),
    true,
    'The first field receives focus',
  );
  // A modal must keep keyboard focus away from the register behind it.
  await p.keyboard.press('Tab');
  assert.equal(
    await formDialog.evaluate((dialog) => dialog.contains(document.activeElement)),
    true,
  );
  await addButton.evaluate((button) => button.focus());
  assert.equal(
    await formDialog.evaluate((dialog) => dialog.contains(document.activeElement)),
    true,
    'Background controls cannot receive focus while the modal is open',
  );
  await p.keyboard.press('Escape');
  await formDialog.waitFor({ state: 'hidden' });
  assert.deepEqual(await workspaceBounds(), beforeAdd, 'Cancelling Add keeps the selected details');
  assert.equal(await addButton.evaluate((button) => button === document.activeElement), true);
  assert.equal(
    state.detailsStarted.length,
    detailRequestsBeforeAdd,
    'Cancelling does not refetch the same animal',
  );
  await addButton.click();
  await formDialog.getByRole('textbox', { name: /^Name/ }).fill('Keep this draft');
  p.once('dialog', (dialog) => dialog.dismiss());
  await p.keyboard.press('Escape');
  assert.equal(
    await formDialog.getByRole('textbox', { name: /^Name/ }).inputValue(),
    'Keep this draft',
  );
  p.once('dialog', (dialog) => dialog.accept());
  await formDialog.getByRole('button', { name: 'Close form', exact: true }).click();
  await formDialog.waitFor({ state: 'hidden' });
  assert.equal(state.creates, 0, 'Dismissing a form does not write to the API');
  await p.getByRole('checkbox', { name: 'Compare Horse 1', exact: true }).check();
  await p.getByRole('checkbox', { name: 'Compare Horse 2', exact: true }).check();
  assert.equal(
    await p.getByRole('checkbox', { name: 'Compare Horse 3', exact: true }).isDisabled(),
    true,
  );
  await p.getByRole('button', { name: 'Compare animals', exact: true }).click();
  const compare = p.getByRole('dialog', { name: 'Compare animals', exact: true });
  await compare.getByRole('columnheader', { name: 'Horse 2', exact: true }).waitFor();
  assert.match(await compare.innerText(), /399.99/);
  await p.keyboard.press('Escape');
  await compare.waitFor({ state: 'hidden' });
  await details.getByRole('button', { name: 'Edit animal', exact: true }).click();
  await p.getByRole('textbox', { name: /^Name/ }).fill('');
  await formDialog.getByRole('button', { name: 'Save changes', exact: true }).click();
  await p.getByText('Enter a name.', { exact: true }).waitFor();
  assert.equal(state.updates.length, 0);
  await p.getByRole('textbox', { name: /^Name/ }).fill('Edited animal');
  await p.getByRole('textbox', { name: /^Weight/ }).fill('-1');
  await formDialog.getByRole('button', { name: 'Save changes', exact: true }).click();
  await p
    .getByText('Enter a finite number of 0 or more, or leave blank.', { exact: true })
    .waitFor();
  await p.getByRole('textbox', { name: /^Weight/ }).fill('400');
  await formDialog.getByRole('button', { name: 'Save changes', exact: true }).click();
  await details.getByRole('heading', { name: 'Edited animal', exact: true }).waitFor();
  assert.equal(state.updates.length, 1);
  assert.equal(state.updates[0].payload.id, undefined);
  assert.equal(state.updates[0].payload.profile.owner.team, 'North');
  assert.equal(state.updates[0].payload.profile.physical.measurementSource, 'vet');
  await p.getByRole('button', { name: 'Add animal', exact: true }).click();
  await p.getByRole('textbox', { name: /^Name/ }).fill('New arrival');
  await formDialog.getByRole('button', { name: 'Add animal', exact: true }).click();
  await details.getByRole('heading', { name: 'New arrival', exact: true }).waitFor();
  await p.getByRole('button', { name: 'New arrival', exact: true }).waitFor();
  assert.equal(state.creates, 1);
  assert.ok((await p.locator('.animal-table tbody tr').count()) <= 10);
  assert.equal(state.horses.at(-1).profile, null);
  state.failNextUpdate = true;
  await details.getByRole('button', { name: 'Edit animal', exact: true }).click();
  await p.getByRole('textbox', { name: /^Name/ }).fill('Draft remains');
  await formDialog.getByRole('button', { name: 'Save changes', exact: true }).click();
  await p.getByText('Could not confirm the save.', { exact: true }).waitFor();
  assert.equal(await p.getByRole('textbox', { name: /^Name/ }).inputValue(), 'Draft remains');
  assert.equal(state.updates.length, 2);
  await p.waitForTimeout(300);
  assert.equal(state.updates.length, 2, 'Failed writes are not automatically retried');
  p.once('dialog', (dialog) => dialog.accept());
  await formDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await details.getByRole('heading', { name: 'New arrival', exact: true }).waitFor();
  state.failNewestDetail = true;
  await p.getByRole('button', { name: 'Add animal', exact: true }).click();
  await p.getByRole('textbox', { name: /^Name/ }).fill('Created despite read failure');
  await formDialog.getByRole('button', { name: 'Add animal', exact: true }).click();
  await p.getByText('Animal added.', { exact: true }).waitFor();
  await details.getByRole('button', { name: 'Retry animal details', exact: true }).waitFor();
  assert.equal(
    await details.getByRole('button', { name: 'Edit animal', exact: true }).isDisabled(),
    true,
    'A failed initial read cannot edit an unhydrated create snapshot',
  );
  assert.equal(state.creates, 2);
  assert.equal(await details.getByRole('button', { name: 'Add animal', exact: true }).count(), 0);
  state.failNewestDetail = false;
  await details.getByRole('button', { name: 'Retry animal details', exact: true }).click();
  await details
    .getByRole('heading', { name: 'Created despite read failure', exact: true })
    .waitFor();
  assert.equal(state.creates, 2, 'Retrying the follow-up read never creates a duplicate');
  await p.getByRole('button', { name: 'Previous page', exact: true }).click();
  state.delays['horse-2'] = 600;
  await p.getByRole('button', { name: 'Horse 2', exact: true }).click();
  for (let i = 0; i < 40 && !state.detailsStarted.includes('horse-2'); i++)
    await p.waitForTimeout(10);
  await p.getByRole('button', { name: 'Horse 3', exact: true }).click();
  await details.getByRole('heading', { name: 'Horse 3', exact: true }).waitFor();
  await p.waitForTimeout(800);
  assert.equal(
    await details.getByRole('heading', { name: 'Horse 2', exact: true }).count(),
    0,
    'Old detail responses cannot replace the new selection',
  );
  state.delays['horse-4'] = 3500;
  await p.getByRole('button', { name: 'Horse 4', exact: true }).click();
  await details
    .getByText('This is taking longer than usual. You can keep waiting.', { exact: true })
    .waitFor();
  await details.getByRole('heading', { name: 'Horse 4', exact: true }).waitFor();
  state.horses[4].profile.favouriteFood = 123;
  state.horses[4].profile.physical.weight = null;
  await p.getByRole('button', { name: 'Horse 5', exact: true }).click();
  await details.getByRole('heading', { name: 'Horse 5', exact: true }).waitFor();
  await details.getByText(/Some values were missing or unrecognised/).waitFor();
  assert.equal(
    await details
      .getByText('Classification', { exact: true })
      .locator('..')
      .locator('dd')
      .innerText(),
    '-',
  );
  assert.equal(
    await details.getByText('Weight (kg)', { exact: true }).locator('..').locator('dd').innerText(),
    '-',
  );
  state.failList = true;
  await p.getByRole('button', { name: 'Refresh animal list', exact: true }).click();
  await p.getByRole('button', { name: 'Retry animal list', exact: true }).waitFor();
  assert.equal(
    await p.locator('.animal-table tbody tr').count(),
    10,
    'A refresh failure retains the prior usable list',
  );
  state.failList = false;
  await p.getByRole('button', { name: 'Retry animal list', exact: true }).click();
  await p
    .getByRole('button', { name: 'Retry animal list', exact: true })
    .waitFor({ state: 'hidden' });
  // The server committed this create but the response was lost. Keep the draft,
  // warn about uncertainty, and require a user decision rather than blind retry.
  state.loseCreateResponse = true;
  await p.getByRole('button', { name: 'Add animal', exact: true }).click();
  await p.getByRole('textbox', { name: /^Name/ }).fill('Uncertain arrival');
  await formDialog.getByRole('button', { name: 'Add animal', exact: true }).click();
  await p
    .getByText(
      'The request may have reached the server. Refresh and check the list before saving again to avoid duplicates.',
      { exact: true },
    )
    .waitFor();
  assert.equal(state.creates, 3);
  await p.waitForTimeout(400);
  assert.equal(state.creates, 3);
  assert.equal(await p.getByRole('textbox', { name: /^Name/ }).inputValue(), 'Uncertain arrival');
  p.once('dialog', (dialog) => dialog.accept());
  await formDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await p.getByRole('button', { name: 'Refresh animal list', exact: true }).click();
  await p.getByRole('button', { name: 'Next page', exact: true }).click();
  await p.getByRole('button', { name: 'Uncertain arrival', exact: true }).waitFor();
  assert.equal(state.creates, 3, 'Checking the list does not resubmit the write');
  await mkdir(path.join(root, 'test-results'), { recursive: true });
  await p.screenshot({ path: path.join(root, 'test-results/desktop.png'), fullPage: true });
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 667, height: 375 },
  ]) {
    await p.setViewportSize(viewport);
    // Check the full document and each interactive overlay, including a short
    // landscape viewport where scrolling is needed to reach form actions.
    await p.evaluate(() => scrollTo(0, 0));
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `Register fits ${viewport.width}px`,
    );
    const before = await workspaceBounds();
    await addButton.click();
    await formDialog.waitFor();
    assert.deepEqual(await workspaceBounds(), before, 'Dialog does not move the mobile register');
    const bounds = await formDialog.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= viewport.width);
    assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= viewport.height);
    assert.ok(
      await formDialog.evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth),
      'Form has no horizontal overflow',
    );
    if (viewport.width === 390) {
      await p.screenshot({ path: path.join(root, 'test-results/mobile-add.png') });
    }
    await formDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await formDialog.waitFor({ state: 'hidden' });
    // Cancel preserves scroll as well as selected content.
    assert.deepEqual(await workspaceBounds(), before);
    await p.getByRole('button', { name: 'Compare animals', exact: true }).click();
    await compare.getByRole('columnheader', { name: 'Horse 2', exact: true }).waitFor();
    assert.ok(
      await compare.evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth),
      'Comparison fits its dialog',
    );
    if (viewport.width === 390) {
      await p.screenshot({ path: path.join(root, 'test-results/mobile-compare.png') });
    }
    await p.keyboard.press('Escape');
    await details.getByRole('button', { name: 'Edit animal', exact: true }).click();
    await formDialog.waitFor();
    assert.ok(
      await formDialog.evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth),
      'Edit form fits its dialog',
    );
    await p.keyboard.press('Escape');
    await formDialog.waitFor({ state: 'hidden' });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: path.join(root, 'test-results/mobile.png'), fullPage: true });
  assert.deepEqual(errors, []);
  console.log(
    'PASS browser: pagination, details/unknowns, exact-two comparison, validation and nested-field preservation, CRUD, saved-create/failed-read recovery, uncertain-write/draft recovery, reordered and slow reads, failed list refresh, stable dialog layout, focus restoration, dirty-draft dismissal and responsive register/add/edit/compare at 320–1440px including landscape.',
  );
} catch (error) {
  const p = browser?.contexts()[0]?.pages()[0];
  if (p) {
    await mkdir(path.join(root, 'test-results'), { recursive: true });
    await p
      .screenshot({ path: path.join(root, 'test-results/failure.png'), fullPage: true })
      .catch(() => {});
    console.error('Page state:', (await p.locator('body').innerText()).slice(-4000));
  }
  console.error('Vite output:', viteLog);
  throw error;
} finally {
  await browser?.close();
  vite.kill('SIGTERM');
  for (const timer of timers) clearTimeout(timer);
  backend.closeAllConnections();
  await new Promise((resolve) => backend.close(resolve));
}
