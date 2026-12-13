import { test, expect } from '@playwright/test';
async function register(page) {
  await page.route('https://**', (r) => r.abort());
  page.on('pageerror', (e) => console.error(e));

  await page.locator('.switch-auth').click();
  for (const [key, value] of Object.entries({
    name: 'Test Host',
    email: 'qa' + Date.now() + '@example.test',
    password: 'Screening42',
    confirm: 'Screening42',
  }))
    await page.locator('[name=' + key + ']').fill(value);
  await page.getByText('Create account', { exact: true }).last().click();
}
async function create(page) {
  await page.goto('/');
  await register(page);
  await page.locator('[name=title]').fill('Friday classics');
  await page.getByRole('button', { name: 'Create room' }).click();
}
test('host registers and the second movie wins', async ({ page }) => {
  await create(page);
  for (const title of ['Interstellar', 'Toy Story']) {
    await page
      .locator('.film-card')
      .filter({ hasText: title })
      .getByText('Nominate', { exact: true })
      .click();
    await expect(page.locator('.nominee-list')).toContainText(title);
  }
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  await click('Open voting');
  await page
    .locator('.nominee-item')
    .last()
    .getByRole('button', { name: 'Vote', exact: true })
    .click();
  await expect(page.locator('.btn-voted')).toBeVisible();
  await click('Close voting');
  await click('Confirm');
  await expect(page.locator('.winner-title')).toHaveText('Toy Story');
  await page.reload();
  await expect(page.locator('.winner-title')).toHaveText('Toy Story');
  expect(
    await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('last-'))),
  ).toEqual([]);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await register(page);
  await expect(page.locator('[name=title]')).toBeVisible();
  await expect(page.locator('.room-item')).toHaveCount(0);
});

test('expired server deadline disables both ballots', async ({ page }) => {
  await page.route('**/api.php?op=room&**', async (route) => {
    const response = await route.fetch(),
      json = await response.json();
    if (json.room?.phase === 'voting') json.room.voting_ends_at = json.now - 1;
    await route.fulfill({ response, json });
  });
  await create(page);
  for (const title of ['Interstellar', 'Toy Story']) {
    await page
      .locator('.film-card')
      .filter({ hasText: title })
      .getByText('Nominate', { exact: true })
      .click();
    await expect(page.locator('.nominee-list')).toContainText(title);
  }
  await page.getByRole('button', { name: 'Open voting' }).click();
  await expect(page.locator('.nominee-action button:disabled')).toHaveCount(2);
});

test('reconnect replaces local fallback without a reload', async ({ page }) => {
  let restored = false;
  await page.route('**/api.php?op=movies&**', async (route) => {
    const response = await route.fetch(),
      json = await response.json();
    json.source = restored ? 'live' : 'fallback';
    if (!restored) json.films = json.films.slice(0, 1);
    await route.fulfill({ response, json });
  });
  await create(page);
  await expect(page.locator('[data-source=fallback]')).toBeVisible();
  restored = true;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.locator('[data-source=live]')).toBeVisible();
  await expect(page.locator('.film-card')).toHaveCount(3);
});

test('fresh invite survives login but legacy room keys are cleared', async ({ page, browser }) => {
  await create(page);
  await expect(page.locator('.invite-code-row')).toBeVisible();
  const guest = await browser.newPage();
  await guest.addInitScript(() => localStorage.setItem('last-999', '11112222'));
  await guest.goto(page.url());
  await register(guest);
  await expect(guest.locator('.member-chip')).toHaveCount(2);
  expect(await guest.evaluate(() => localStorage.getItem('last-999'))).toBe(null);
  await guest.close();
});
