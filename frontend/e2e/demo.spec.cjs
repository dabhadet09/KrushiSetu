const { expect, test } = require('@playwright/test');

const database = process.env.KRUSHI_DEMO_DATABASE || '';
if (!/^krushisetu_demo_[a-z0-9_]{1,30}$/.test(database)) throw new Error('Set KRUSHI_DEMO_DATABASE to the isolated seeded demo database.');

test('consumer can use the real seeded marketplace on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByText(`Demo ${database}`)).toBeVisible();
  await expect(page.getByText('Development service online')).toBeVisible();
  await page.getByLabel('Language / भाषा').selectOption('mr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'mr');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('शेताशी जवळीक');
  await page.reload();
  await expect(page.getByLabel('Language / भाषा')).toHaveValue('mr');
  await page.getByLabel('Language / भाषा').selectOption('en');
  await page.getByLabel('Email address').fill('demo-consumer@krushisetu.invalid');
  await page.getByLabel('Password').fill('local-demo-only');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, Demo Consumer' })).toBeVisible();
  const offer = page.locator('.offer-list li').filter({ hasText: `Demo ${database}` });
  await offer.getByLabel('Quantity (kg)').fill('1');
  await offer.getByRole('button', { name: 'Reserve produce' }).click();
  await expect(page.getByText('Reserved. Total ₹25.50; no payment was taken.')).toBeVisible();
  const order = page.locator('#orders li').filter({ hasText: `Demo ${database}` }).first();
  await expect(order).toContainText('Reserved');
  await order.getByRole('button', { name: 'Cancel reservation' }).click();
  await expect(page.getByText('Reservation cancelled. No payment was taken.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  await page.setViewportSize({ width: 320, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});
