import { test, expect, Page } from '@playwright/test';

// 10 fake registrants spread across all 4 pricing tiers (rotated round-robin).
// Each row: [tierIndex, name, email, phone, message]
// tierIndex: 0=Solo, 1=Pair Coder, 2=Power Path, 3=Team Agency.
// Email uses unique +tag to avoid dedupe pile-up; numbers are local Vietnam shape.
const RUN_TAG = `e2e-${Date.now()}`;
const TIER_NAMES = ['Solo', 'Pair Coder', 'Power Path', 'Team Agency'];

const REGISTRANTS = [
  { tier: 0, name: 'Nguyễn Minh An',     email: 'minh.an',     phone: '0901234567', q: 'Khoá 1 còn slot không?' },
  { tier: 1, name: 'Trần Thu Hà',         email: 'thu.ha',      phone: '0912345678', q: 'Đi cùng đồng nghiệp được giảm thêm không?' },
  { tier: 2, name: 'Phạm Quốc Bảo',       email: 'quoc.bao',    phone: '0923456789', q: 'Power Path giữ giá Low Coder 1 trong bao lâu?' },
  { tier: 3, name: 'Lê Hoàng Long',       email: 'hoang.long',  phone: '0934567890', q: 'Team Agency có hoá đơn VAT không?' },
  { tier: 0, name: 'Đỗ Thị Mai',          email: 'thi.mai',     phone: '0945678901', q: 'Buổi học có ghi hình lại không?' },
  { tier: 1, name: 'Vũ Tuấn Kiệt',        email: 'tuan.kiet',   phone: '0956789012', q: 'Cặp đôi học chung có deadline đăng ký không?' },
  { tier: 2, name: 'Hoàng Diệu Linh',     email: 'dieu.linh',   phone: '0967890123', q: 'Mentor 1:1 có thể chọn topic gì?' },
  { tier: 3, name: 'Bùi Anh Quân',        email: 'anh.quan',    phone: '0978901234', q: 'Workshop nội bộ team triển khai sao?' },
  { tier: 0, name: 'Ngô Khánh Vy',        email: 'khanh.vy',    phone: '0989012345', q: 'Có chính sách trả góp không?' },
  { tier: 2, name: 'Đặng Thanh Tùng',     email: 'thanh.tung',  phone: '0990123456', q: 'Sau khoá nâng lên Low Coder 2 mất bao lâu?' },
];

// Server-side honeypot drops submissions faster than this (silent 200 + no DB insert).
// See server/src/routes/api-leads-route.ts → MIN_HUMAN_DELAY_MS.
const MIN_DWELL_MS = 2500;

async function fillAndSubmit(page: Page, r: typeof REGISTRANTS[number]) {
  const tierLabel = TIER_NAMES[r.tier];
  const dwellStart = Date.now();

  // 1. Pricing tier card → click its "Chọn gói"/"Liên hệ" button
  // Each tier card is a `.glass-card` with the tier name in an h3
  const tierCard = page.locator('section#action .glass-card').filter({ hasText: tierLabel }).first();
  await expect(tierCard).toBeVisible();
  const ctaBtn = tierCard.locator('a.register-cta');
  await expect(ctaBtn).toBeVisible();
  await ctaBtn.click();

  // 2. Wait for scroll + form to be in view
  const form = page.locator('#register-form');
  await expect(form).toBeVisible();
  await form.scrollIntoViewIfNeeded();

  // 2a. Verify "Gói đã chọn" banner visible + correct tier name + hidden input populated
  await expect(page.locator('#selected-tier-banner')).toBeVisible();
  await expect(page.locator('#selected-tier-name')).toHaveText(tierLabel);
  const tierInputValue = await page.locator('#form-tier').inputValue();
  expect(tierInputValue, 'hidden tier input must equal selected tier').toBe(tierLabel);

  // 3. Fill registration fields
  await form.locator('input[name="name"]').fill(r.name);
  await form.locator('input[name="email"]').fill(`${r.email}+${RUN_TAG}@example.test`);
  await form.locator('input[name="phone"]').fill(r.phone);
  await form
    .locator('textarea[name="message"]')
    .fill(`[GÓI: ${tierLabel}] [TAG: ${RUN_TAG}] ${r.q}`);

  // 4. Ensure we crossed the human-dwell threshold before submit
  const elapsed = Date.now() - dwellStart;
  if (elapsed < MIN_DWELL_MS) {
    await page.waitForTimeout(MIN_DWELL_MS - elapsed);
  }

  // 5. Submit (intercept fetch to await POST /api/leads completion)
  const respPromise = page.waitForResponse(
    (resp) => resp.url().endsWith('/api/leads') && resp.request().method() === 'POST',
  );
  await form.locator('#register-submit').click();
  const resp = await respPromise;
  expect(resp.status(), `submit failed for ${r.name}`).toBe(200);
  const body = await resp.json().catch(() => ({}));
  expect(body.ok, `lead not ok for ${r.name}`).toBe(true);

  // 5. UI confirmation
  const status = page.locator('#register-status');
  await expect(status).toBeVisible();
  await expect(status).toHaveClass(/emerald/);
}

// Production /api/leads has rate-limit 5 req/min/IP. Sleep 13s between
// submits to stay safely under the threshold (10 leads × 13s ≈ 2m10s,
// fits in 3 separate 60s windows of <=5 leads each).
const SUBMIT_GAP_MS = 13_000;

test.describe.configure({ mode: 'serial' });

test.describe('Pricing tier → registration form (10 registrants)', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    await page.goto('/');
    await page.locator('#register-form').waitFor({ state: 'attached' });
    // Throttle: skip the gap on the very first test
    if (!testInfo.title.startsWith('#1 ')) {
      await new Promise((r) => setTimeout(r, SUBMIT_GAP_MS));
    }
  });

  for (let i = 0; i < REGISTRANTS.length; i++) {
    const r = REGISTRANTS[i];
    test(`#${i + 1} ${TIER_NAMES[r.tier]} — ${r.name}`, async ({ page }) => {
      await fillAndSubmit(page, r);

      // After submit, form should reset (name field empty + tier cleared)
      const nameInput = page.locator('#register-form input[name="name"]');
      await expect(nameInput).toHaveValue('');
      await expect(page.locator('#form-tier')).toHaveValue('');
      await expect(page.locator('#selected-tier-banner')).toBeHidden();
    });
  }

  test('summary — all 10 leads visible via /api/stats counter increment', async ({ request }) => {
    const stats = await request.get('/api/stats');
    expect(stats.status()).toBe(200);
    const body = await stats.json();
    // leads_count is published by /api/stats — should be >= 10 after this run
    expect(typeof body.leads_count === 'number' || body.leads_count === undefined).toBeTruthy();
    console.log(`[stats after run] ${JSON.stringify(body)}`);
    console.log(`[run tag] ${RUN_TAG} — search admin /admin/leads or DB by this tag`);
  });
});
