import { test, expect } from './fixture.mjs';
import AxeBuilder from '@axe-core/playwright';

const details = (page) => page.getByRole('region', { name: 'Animal details', exact: true });
const form = (page) => page.getByRole('dialog', { name: /^(Add|Edit) animal$/ });
const addButton = (page) =>
  page
    .getByRole('button', { name: 'Add animal', exact: true })
    .and(page.locator('[aria-haspopup="dialog"]'));

async function select(page, name) {
  await page.getByRole('button', { name, exact: true }).click();
  await expect(details(page).getByRole('heading', { name, exact: true })).toBeVisible();
}

async function openAdd(page, name) {
  await addButton(page).click();
  if (name) await form(page).getByRole('textbox', { name: /^Name/ }).fill(name);
}

async function submit(page, label = 'Add animal') {
  await form(page).getByRole('button', { name: label, exact: true }).click();
}

test.beforeEach(async ({ page, environment }) => {
  await page.goto(environment.origin);
  await expect(page.getByRole('button', { name: 'Horse 1', exact: true })).toBeVisible();
});

test(
  'Read and edit the register using keyboard-accessible controls',
  { tag: '@accessibility' },
  async ({ page }) => {
    const check = async () => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(violations).toEqual([]);
    };
    await check();
    await openAdd(page);
    await expect(form(page).getByRole('textbox', { name: /^Name/ })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(form(page).getByRole('textbox', { name: /^Favourite food/ })).toBeFocused();
    await check();
    await page.keyboard.press('Escape');
    await expect(addButton(page)).toBeFocused();
    await select(page, 'Horse 1');
    await details(page).getByRole('button', { name: 'Edit animal', exact: true }).click();
    await check();
    await page.keyboard.press('Escape');
    await page.getByRole('checkbox', { name: 'Compare Horse 1', exact: true }).check();
    await page.getByRole('checkbox', { name: 'Compare Horse 2', exact: true }).check();
    await page.getByRole('button', { name: 'Compare animals', exact: true }).click();
    await check();
  },
);

test(
  'Task 1: list at most 10 names and page through the remaining horses',
  { tag: '@journey' },
  async ({ page }) => {
    await expect(
      page.getByRole('table', { name: /Animal names and classification/ }).locator('tbody tr'),
    ).toHaveCount(10);
    await page.getByRole('button', { name: 'Next page', exact: true }).click();
    await expect(
      page.getByRole('table', { name: /Animal names and classification/ }).locator('tbody tr'),
    ).toHaveCount(4);
    await expect(page.getByRole('button', { name: 'Horse 11', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next page', exact: true })).toBeDisabled();
    await page.getByRole('button', { name: 'Previous page', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Horse 1', exact: true })).toBeVisible();
  },
);

test(
  'Task 2: inspect every returned detail and show a dash for missing values',
  { tag: '@journey' },
  async ({ page }) => {
    await select(page, 'Horse 1');
    await expect(details(page).getByText('399.99', { exact: true })).toBeVisible();
    await expect(
      details(page).getByText('Favourite food', { exact: true }).locator('..').locator('dd'),
    ).toHaveText('-');
    await expect(details(page).getByText('profile.owner.team', { exact: true })).toBeVisible();
    await expect(details(page).getByText('North', { exact: true })).toBeVisible();
  },
);

test(
  'Task 3: classify below 400 kg as pony and exactly 400 kg as horse',
  { tag: '@journey' },
  async ({ page }) => {
    await select(page, 'Horse 1');
    await expect(
      details(page).getByText('Classification', { exact: true }).locator('..').locator('dd'),
    ).toHaveText('Pony');
    await select(page, 'Horse 2');
    await expect(
      details(page).getByText('Classification', { exact: true }).locator('..').locator('dd'),
    ).toHaveText('Horse');
  },
);

test(
  'Task 4: validate edits and preserve unrelated nested data on save',
  { tag: '@journey' },
  async ({ page, state }) => {
    await select(page, 'Horse 1');
    await details(page).getByRole('button', { name: 'Edit animal', exact: true }).click();
    await form(page).getByRole('textbox', { name: /^Name/ }).fill('');
    await submit(page, 'Save changes');
    await expect(form(page).getByText('Enter a name.', { exact: true })).toBeVisible();
    expect(state.updates).toHaveLength(0);
    await form(page).getByRole('textbox', { name: /^Name/ }).fill('Updated horse');
    await form(page)
      .getByRole('textbox', { name: /^Weight/ })
      .fill('-1');
    await submit(page, 'Save changes');
    await expect(
      form(page).getByText('Enter a finite number of 0 or more, or leave blank.', { exact: true }),
    ).toBeVisible();
    await form(page)
      .getByRole('textbox', { name: /^Weight/ })
      .fill('400');
    await submit(page, 'Save changes');
    await expect(
      details(page).getByRole('heading', { name: 'Updated horse', exact: true }),
    ).toBeVisible();
    expect(state.updates).toHaveLength(1);
    expect(state.updates[0].payload).not.toHaveProperty('id');
    expect(state.updates[0].payload.profile.owner.team).toBe('North');
    expect(state.updates[0].payload.profile.physical.measurementSource).toBe('vet');
  },
);

test(
  'Task 5: add a name-only horse and find it selected on its list page',
  { tag: '@journey' },
  async ({ page, state }) => {
    await openAdd(page, 'New arrival');
    await submit(page);
    await expect(
      details(page).getByRole('heading', { name: 'New arrival', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'New arrival', exact: true })).toBeVisible();
    await expect(
      page.getByRole('table', { name: /Animal names and classification/ }).locator('tbody tr'),
    ).toHaveCount(5);
    expect(state.creates).toBe(1);
    expect(state.horses.at(-1).profile).toBeNull();
  },
);

test(
  'Task 6: select exactly two horses across pages and compare side by side',
  { tag: '@journey' },
  async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Compare Horse 1', exact: true }).check();
    await expect(page.getByRole('button', { name: 'Compare animals', exact: true })).toBeDisabled();
    await page.getByRole('button', { name: 'Next page', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Compare Horse 11', exact: true }).check();
    await expect(
      page.getByRole('checkbox', { name: 'Compare Horse 12', exact: true }),
    ).toBeDisabled();
    const trigger = page.getByRole('button', { name: 'Compare animals', exact: true });
    await trigger.click();
    const comparison = page.getByRole('dialog', { name: 'Compare animals', exact: true });
    await expect(
      comparison.getByRole('columnheader', { name: 'Horse 1', exact: true }),
    ).toBeVisible();
    await expect(
      comparison.getByRole('columnheader', { name: 'Horse 11', exact: true }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(comparison).toBeHidden();
    await expect(trigger).toBeFocused();
  },
);

test(
  'Cancel Add without moving the register or discarding the selected record',
  { tag: '@journey' },
  async ({ page, state }) => {
    await select(page, 'Horse 1');
    await addButton(page).scrollIntoViewIfNeeded();
    const bounds = () => page.getByTestId('register-workspace').boundingBox();
    const before = await bounds();
    const requestCount = state.detailsStarted.length;
    await openAdd(page);
    expect(await bounds()).toEqual(before);
    await expect(form(page).getByRole('textbox', { name: /^Name/ })).toBeFocused();
    await page.keyboard.press('Tab');
    const nextField = form(page).getByRole('textbox', { name: /^Favourite food/ });
    await expect(nextField).toBeFocused();
    await addButton(page).evaluate((button) => button.focus());
    await expect(nextField).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(form(page)).toBeHidden();
    expect(await bounds()).toEqual(before);
    await expect(addButton(page)).toBeFocused();
    await expect(
      details(page).getByRole('heading', { name: 'Horse 1', exact: true }),
    ).toBeVisible();
    expect(state.detailsStarted).toHaveLength(requestCount);
  },
);

test(
  'Keep a dirty draft when discard is rejected; close only when confirmed',
  { tag: '@journey' },
  async ({ page, state }) => {
    await openAdd(page, 'Keep my draft');
    page.once('dialog', (dialog) => dialog.dismiss());
    await page.keyboard.press('Escape');
    await expect(form(page).getByRole('textbox', { name: /^Name/ })).toHaveValue('Keep my draft');
    page.once('dialog', (dialog) => dialog.accept());
    await form(page).getByRole('button', { name: 'Close form', exact: true }).click();
    await expect(form(page)).toBeHidden();
    expect(state.creates).toBe(0);
  },
);

test(
  'Retain the draft after a failed save without automatically repeating the write',
  { tag: '@journey' },
  async ({ page, state }) => {
    await select(page, 'Horse 1');
    state.failNextUpdate = true;
    await details(page).getByRole('button', { name: 'Edit animal', exact: true }).click();
    await form(page).getByRole('textbox', { name: /^Name/ }).fill('Draft remains');
    await submit(page, 'Save changes');
    await expect(form(page).getByRole('alert')).toContainText('Could not confirm the save.');
    await expect(form(page).getByRole('textbox', { name: /^Name/ })).toHaveValue('Draft remains');
    expect(state.updates).toHaveLength(1);
    await submit(page, 'Save changes');
    await expect(
      details(page).getByRole('heading', { name: 'Draft remains', exact: true }),
    ).toBeVisible();
    expect(state.updates).toHaveLength(2);
  },
);

test(
  'Ignore an old detail response after selecting another horse',
  { tag: '@journey' },
  async ({ page, state }) => {
    state.delays['horse-1'] = 700;
    await page.getByRole('button', { name: 'Horse 1', exact: true }).click();
    await expect.poll(() => state.detailsStarted.includes('horse-1')).toBe(true);
    await select(page, 'Horse 2');
    await page.waitForTimeout(800);
    await expect(
      details(page).getByRole('heading', { name: 'Horse 2', exact: true }),
    ).toBeVisible();
  },
);

test(
  'Explain slow reads, tolerate incomplete records and retain the list after refresh failure',
  { tag: '@journey' },
  async ({ page, state }) => {
    state.delays['horse-1'] = 3500;
    await page.getByRole('button', { name: 'Horse 1', exact: true }).click();
    await expect(details(page).getByRole('status')).toContainText(
      'This is taking longer than usual',
      { timeout: 5000 },
    );
    await expect(
      details(page).getByRole('heading', { name: 'Horse 1', exact: true }),
    ).toBeVisible();
    state.horses[1].profile.favouriteFood = 123;
    state.horses[1].profile.physical.weight = null;
    await select(page, 'Horse 2');
    await expect(details(page).getByText(/Some values were missing or unrecognised/)).toBeVisible();
    state.failList = true;
    await page.getByRole('button', { name: 'Refresh animal list', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Showing the last available information.');
    await expect(
      page.getByRole('table', { name: /Animal names and classification/ }).locator('tbody tr'),
    ).toHaveCount(10);
    state.failList = false;
    await page.getByRole('button', { name: 'Retry animal list', exact: true }).click();
    await expect(page.getByRole('alert')).toBeHidden();
  },
);

test(
  'Recover a confirmed create with a failed detail read without creating a duplicate',
  { tag: '@journey' },
  async ({ page, state }) => {
    state.failNewestDetail = true;
    await openAdd(page, 'Saved once');
    await submit(page);
    await expect(
      details(page).getByRole('button', { name: 'Retry animal details', exact: true }),
    ).toBeVisible();
    await expect(
      details(page).getByRole('button', { name: 'Edit animal', exact: true }),
    ).toBeDisabled();
    expect(state.creates).toBe(1);
    state.failNewestDetail = false;
    await details(page).getByRole('button', { name: 'Retry animal details', exact: true }).click();
    await expect(
      details(page).getByRole('heading', { name: 'Saved once', exact: true }),
    ).toBeVisible();
    await expect(
      details(page).getByRole('button', { name: 'Edit animal', exact: true }),
    ).toBeEnabled();
    expect(state.creates).toBe(1);
  },
);

test(
  'Warn when a create response is lost and let the user check the list',
  { tag: '@journey' },
  async ({ page, state }) => {
    state.loseCreateResponse = true;
    await openAdd(page, 'Possibly saved');
    await submit(page);
    await expect(form(page).getByRole('alert')).toContainText(
      'The request may have reached the server.',
    );
    await expect(form(page).getByRole('textbox', { name: /^Name/ })).toHaveValue('Possibly saved');
    expect(state.creates).toBe(1);
    page.once('dialog', (dialog) => dialog.accept());
    await form(page).getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.getByRole('button', { name: 'Refresh animal list', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Your animals 15', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Next page', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Possibly saved', exact: true })).toBeVisible();
    expect(state.creates).toBe(1);
  },
);

test(
  'Use register and form/comparison dialogs on narrow and landscape screens',
  { tag: '@journey' },
  async ({ page }) => {
    await select(page, 'Horse 1');
    await page.getByRole('checkbox', { name: 'Compare Horse 1', exact: true }).check();
    await page.getByRole('checkbox', { name: 'Compare Horse 2', exact: true }).check();
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 667, height: 375 },
      { width: 768, height: 1024 },
    ]) {
      await page.setViewportSize(viewport);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await openAdd(page);
      expect(await form(page).evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth)).toBe(
        true,
      );
      const bounds = await form(page).boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.y).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
      await form(page).getByRole('button', { name: 'Cancel', exact: true }).click();
      await details(page).getByRole('button', { name: 'Edit animal', exact: true }).click();
      expect(await form(page).evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth)).toBe(
        true,
      );
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Compare animals', exact: true }).click();
      const comparison = page.getByRole('dialog', { name: 'Compare animals', exact: true });
      expect(await comparison.evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth)).toBe(
        true,
      );
      await page.keyboard.press('Escape');
    }
  },
);

test(
  'Wait for the initial collection before allowing a create that reconciles the list',
  { tag: '@journey' },
  async ({ page, state }) => {
    let release;
    const ready = new Promise((resolve) => {
      release = resolve;
    });
    await page.route('**/api/horse', async (route) => {
      if (route.request().method() === 'GET') await ready;
      await route.continue();
    });
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(addButton(page)).toBeDisabled();
      await expect(page.getByRole('region', { name: /Your animals/ })).toHaveAttribute(
        'aria-busy',
        'true',
      );
      release();
      await expect(addButton(page)).toBeEnabled();
      await expect(
        page.getByRole('heading', { name: 'Your animals 14', exact: true }),
      ).toBeVisible();
      await openAdd(page, 'After loading');
      await submit(page);
      await expect(
        details(page).getByRole('heading', { name: 'After loading', exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole('heading', { name: 'Your animals 15', exact: true }),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Previous page', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Horse 1', exact: true })).toBeVisible();
      expect(state.horses).toHaveLength(15);
    } finally {
      release();
    }
  },
);

test(
  'Keep the form open during a pending save and submit only once',
  { tag: '@journey' },
  async ({ page, state }) => {
    let release;
    let writes = 0;
    const ready = new Promise((resolve) => {
      release = resolve;
    });
    await page.route('**/api/horse', async (route) => {
      if (route.request().method() === 'PUT') {
        writes++;
        await ready;
      }
      await route.continue();
    });
    try {
      await openAdd(page, 'Pending arrival');
      await submit(page);
      await expect.poll(() => writes).toBe(1);
      await expect(form(page).getByRole('button', { name: 'Saving…', exact: true })).toBeDisabled();
      await expect(form(page).getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled();
      await expect(
        form(page).getByRole('button', { name: 'Close form', exact: true }),
      ).toBeDisabled();
      await page.keyboard.press('Escape');
      await expect(form(page)).toBeVisible();
      await page.keyboard.press('Enter');
      expect(writes).toBe(1);
      release();
      await expect(form(page)).toBeHidden();
      await expect(
        details(page).getByRole('heading', { name: 'Pending arrival', exact: true }),
      ).toBeVisible();
      expect(writes).toBe(1);
      expect(state.creates).toBe(1);
    } finally {
      release();
    }
  },
);
