import { test, expect } from '@playwright/test';
test('external catalog, filter, search, vote and reload', async ({ page }) => {
  test.skip(process.env.LIVE_CATALOG !== '1', 'Requires live provider');
  test.setTimeout(160000);
  await page.route('https://**', (r) => r.abort());
  await page.goto('/');
  await page.locator('.switch-auth').click();
  for (const [key, value] of Object.entries({
    name: 'Live QA',
    email: 'external' + Date.now() + '@example.test',
    password: 'Testing42',
    confirm: 'Testing42',
  }))
    await page.locator('[name=' + key + ']').fill(value);
  await page.locator('.auth form button.btn-primary').click();
  await page.locator('[name=title]').fill('Cinema club');
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  await click('Create room');
  await click('Studio Ghibli');
  const real = page.locator('[data-source="ghibli-live"],[data-source="ghibli-cache"]');
  await expect(real).toBeVisible({ timeout: 75000 });
  console.log('Provider:', await real.getAttribute('data-source'));
  await click('Animation');
  for (const title of ['Castle in the Sky', 'My Neighbor Totoro']) {
    await page.locator('.catalog-section input').fill(title);
    await expect(page.locator('.film-card')).toHaveCount(1, { timeout: 15000 });
    await page
      .locator('.film-card')
      .filter({ hasText: title })
      .getByText('Nominate', { exact: true })
      .click();
    await expect(page.locator('.nominee-list')).toContainText(title);
  }
  await click('Open voting');
  await page
    .locator('.nominee-item')
    .last()
    .getByRole('button', { name: 'Vote', exact: true })
    .click();
  await expect(page.locator('.btn-voted')).toBeVisible();
  await click('Close voting');
  await click('Confirm');
  await expect(page.locator('.winner-title')).toHaveText('My Neighbor Totoro');
  await page.reload();
  await expect(page.locator('.winner-title')).toHaveText('My Neighbor Totoro');
});
