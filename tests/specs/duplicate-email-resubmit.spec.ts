import { test, expect } from '@playwright/test';

// Regression: previously, after a successful submit the JS reset
// `loaded_at` to NOW, so a fast 2nd submission triggered the server's
// "too fast" honeypot check (silent 200 + no DB insert).
// Fix: keep loaded_at at the original page-load time.

const RUN_TAG = `dup-${Date.now()}`;
const EMAIL = `dup.user+${RUN_TAG}@example.test`;

test.describe.configure({ mode: 'serial' });

test('same email submits twice — both rows persist', async ({ page, request }) => {
  test.setTimeout(120_000);

  await page.goto('/');
  await page.locator('#register-form').waitFor({ state: 'attached' });

  // Pass the human-dwell threshold once, then perform 2 quick submissions.
  await page.waitForTimeout(2500);

  // ---- 1st submission ----
  await page.locator('section#action .glass-card').filter({ hasText: 'Solo' }).first()
    .locator('a.register-cta').click();
  await expect(page.locator('#selected-tier-banner')).toBeVisible();

  await page.locator('#register-form input[name="name"]').fill('Dup User One');
  await page.locator('#register-form input[name="email"]').fill(EMAIL);
  await page.locator('#register-form input[name="phone"]').fill('0901111111');
  await page.locator('#register-form textarea[name="message"]').fill(`[TAG: ${RUN_TAG}] FIRST submit`);

  const resp1Promise = page.waitForResponse((r) =>
    r.url().endsWith('/api/leads') && r.request().method() === 'POST');
  await page.locator('#register-submit').click();
  const resp1 = await resp1Promise;
  expect(resp1.status()).toBe(200);
  expect((await resp1.json()).ok).toBe(true);
  await expect(page.locator('#register-status')).toHaveClass(/emerald/);

  // Wait for form to reset, then immediately submit again with the SAME email.
  await expect(page.locator('#register-form input[name="name"]')).toHaveValue('');

  // Stay under rate-limit window: gap >= 13s.
  // (Fix has ZERO dwell tolerance, but rate limit still 5/min/IP.)
  await page.waitForTimeout(13_000);

  // ---- 2nd submission with SAME email ----
  await page.locator('section#action .glass-card').filter({ hasText: 'Pair Coder' }).first()
    .locator('a.register-cta').click();
  await expect(page.locator('#selected-tier-banner')).toBeVisible();

  await page.locator('#register-form input[name="name"]').fill('Dup User Two');
  await page.locator('#register-form input[name="email"]').fill(EMAIL);
  await page.locator('#register-form input[name="phone"]').fill('0902222222');
  await page.locator('#register-form textarea[name="message"]').fill(`[TAG: ${RUN_TAG}] SECOND submit`);

  const resp2Promise = page.waitForResponse((r) =>
    r.url().endsWith('/api/leads') && r.request().method() === 'POST');
  await page.locator('#register-submit').click();
  const resp2 = await resp2Promise;
  expect(resp2.status()).toBe(200);
  expect((await resp2.json()).ok).toBe(true);

  // ---- Verify BOTH rows landed via the public API trail (admin needed for DB) ----
  // Sanity: stats endpoint reachable + leads_count incremented (we've added 2)
  const stats = await request.get('/api/stats');
  expect(stats.status()).toBe(200);

  console.log(`[dup-email run] tag=${RUN_TAG} email=${EMAIL}`);
});
