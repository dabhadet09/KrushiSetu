const { expect, test } = require('@playwright/test');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const database = process.env.KRUSHI_DEMO_DATABASE || '';
if (!/^krushisetu_demo_[a-z0-9_]{1,30}$/.test(database)) throw new Error('Set KRUSHI_DEMO_DATABASE to the isolated seeded demo database.');

test('consumer can use the real seeded marketplace on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByText(`Demo ${database} · Demo pickup point`, { exact: true })).toBeVisible();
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
  const offer = page.locator('.offer-list li').filter({ hasText: `Demo ${database} · Demo pickup point` });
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

test('farmer, coordinator and consumer complete a mock journey in Marathi', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  // This marker is unique to the named disposable database.
  await expect(page.getByText(`Demo ${database}`, { exact: false }).first()).toBeVisible();
  await page.getByLabel('Language / भाषा').selectOption('mr');
  await page.getByLabel('ईमेल पत्ता').fill('demo-farmer@krushisetu.invalid');
  await page.getByLabel('पासवर्ड').fill('local-demo-only');
  await page.getByRole('button', { name: 'साइन इन', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'तुमचे शेतीमाल गट' })).toBeVisible();
  await page.getByLabel('शेतीमाल', { exact: true }).selectOption({ label: 'टोमॅटो' });
  await page.getByLabel('उपलब्ध प्रमाण').fill('2');
  await page.getByLabel('अपेक्षित काढणीची तारीख').fill(new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10));
  await page.getByLabel(/अपेक्षित दर प्रति/).fill('25.50');
  const previousLotIds = new Set((await page.locator('.harvest-list code').allTextContents()).map(value => value.trim()));
  await page.getByRole('button', { name: 'शेतीमाल गट जतन करा' }).click();
  await expect(page.getByText('शेतीमाल गट जतन झाला. ही सार्वजनिक ऑफर नाही.')).toBeVisible();
  let lotId = '';
  await expect.poll(async () => {
    const ids = (await page.locator('.harvest-list code').allTextContents()).map(value => value.trim());
    lotId = ids.find(id => !previousLotIds.has(id)) || '';
    return lotId;
  }).toMatch(/^[0-9a-f-]{36}$/);
  const unlabeled = await page.locator('input:visible:not([type=hidden]), select:visible, textarea:visible').evaluateAll(elements => elements.filter(element => !element.labels?.length && !element.getAttribute('aria-label') && !element.getAttribute('aria-labelledby')).map(element => element.id || element.tagName));
  expect(unlabeled).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();

  await page.getByRole('button', { name: 'साइन आउट' }).click();
  await page.getByLabel('ईमेल पत्ता').fill('demo-coordinator@krushisetu.invalid');
  await page.getByLabel('पासवर्ड').fill('local-demo-only');
  await page.getByRole('button', { name: 'साइन इन', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'समन्वयक कार्यक्षेत्र' })).toBeVisible();
  await page.getByLabel('शेतकऱ्याचा गट क्रमांक').fill(lotId);
  await page.getByRole('button', { name: 'गट तपासल्याची नोंद करा' }).click();
  await expect(page.getByText('गट तपासल्याची नोंद झाली.')).toBeVisible();
  await expect(page.getByLabel('तपासलेला गट')).toHaveValue(lotId);
  await page.getByLabel(/ऑफरचे प्रमाण/).fill('2');
  const community = `Demo ${database} ${Date.now()}`;
  await page.getByLabel('समुदायाचे नाव').fill(community);
  await page.getByLabel('संकलनाचे ठिकाण').fill('Demo hall');
  const future = days => new Date(Date.now() + days * 86400000).toISOString().slice(0, 16);
  await page.getByLabel('ऑर्डरची अंतिम मुदत (IST)').fill(future(2));
  await page.getByLabel('संकलन सुरू (IST)').fill(future(3));
  await page.getByLabel('संकलन समाप्त (IST)').fill(future(4));
  await page.getByRole('button', { name: 'ऑफर प्रसिद्ध करा' }).click();
  await expect(page.getByText('ऑफर प्रसिद्ध झाली. ग्राहक अंतिम मुदतीपूर्वी आरक्षण करू शकतात.')).toBeVisible();
  await expect(page.locator('.offer-list li').filter({ hasText: community })).toBeVisible();

  await page.getByRole('button', { name: 'साइन आउट' }).click();
  await page.getByLabel('ईमेल पत्ता').fill('demo-consumer@krushisetu.invalid');
  await page.getByLabel('पासवर्ड').fill('local-demo-only');
  await page.getByRole('button', { name: 'साइन इन', exact: true }).click();
  const newOffer = page.locator('.offer-list li').filter({ hasText: community });
  await newOffer.getByLabel('प्रमाण (किलो)').fill('1');
  await newOffer.getByRole('button', { name: 'शेतीमाल राखीव करा' }).click();
  await expect(page.getByText('आरक्षित. एकूण ₹25.50; कोणतेही पैसे घेतले नाहीत.')).toBeVisible();

  // Simulate time passing for this synthetic order in the named disposable database.
  // The unique community marker above checks the backend is serving this demo data.
  const sql = `UPDATE reservation_orders SET order_deadline=now()-interval '3 hours', pickup_start=now()-interval '2 hours', pickup_end=now()+interval '1 hour' WHERE community='${community}' AND consumer_id='a5000000-0000-4000-8000-000000000002' RETURNING id`;
  const changed = execFileSync('docker', ['compose', 'exec', '-T', 'db', 'psql', '-v', 'ON_ERROR_STOP=1', '-U', 'krushisetu', '-d', database, '-Atc', sql], { cwd: path.resolve(__dirname, '../..'), encoding: 'utf8' });
  expect(changed).toMatch(/^[0-9a-f-]{36}\s+UPDATE 1\s*$/);

  await page.getByRole('button', { name: 'साइन आउट' }).click();
  await page.getByLabel('ईमेल पत्ता').fill('demo-coordinator@krushisetu.invalid');
  await page.getByLabel('पासवर्ड').fill('local-demo-only');
  await page.getByRole('button', { name: 'साइन इन', exact: true }).click();
  const pickupPanel = page.locator('.harvest-panel').filter({ has: page.getByRole('heading', { name: 'संकलन आणि नमुना नोंदी' }) });
  const pickupOrder = pickupPanel.locator('li').filter({ hasText: community });
  await pickupOrder.getByRole('button', { name: 'संकलनासाठी तयार असल्याची नोंद करा' }).click();
  await pickupOrder.getByRole('button', { name: 'नमुना पेमेंट नोंदवा' }).click();
  await expect(pickupPanel.getByRole('status')).toHaveText('नमुना पेमेंट नोंदवले. पैशांची देवाणघेवाण झाली नाही.');
  await pickupOrder.getByRole('button', { name: 'संकलन झाल्याची नोंद करा' }).click();
  await pickupOrder.getByLabel('शेतकऱ्याच्या नमुना हिशोबाची रक्कम (₹)').fill('20.00');
  await pickupOrder.getByRole('button', { name: 'नमुना हिशोब नोंदवा' }).click();
  await expect(pickupPanel.getByRole('status')).toHaveText('नमुना हिशोब नोंदवला. पैशांची देवाणघेवाण झाली नाही.');

  await page.getByRole('button', { name: 'साइन आउट' }).click();
  await page.getByLabel('ईमेल पत्ता').fill('demo-farmer@krushisetu.invalid');
  await page.getByLabel('पासवर्ड').fill('local-demo-only');
  await page.getByRole('button', { name: 'साइन इन', exact: true }).click();
  const settlements = page.locator('.harvest-panel').filter({ has: page.getByRole('heading', { name: 'नमुना हिशोब', exact: true }) });
  await expect(settlements.locator('li').filter({ hasText: community })).toContainText('₹20.00');
  await page.setViewportSize({ width: 320, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});

test('desktop navigation is keyboard reachable and has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByText(`Demo ${database}`, { exact: false }).first()).toBeVisible();
  await page.getByRole('link', { name: 'Offers', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Your account ↗' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Language / भाषा')).toBeFocused();
  await page.getByLabel('Language / भाषा').selectOption('mr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'mr');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
});
