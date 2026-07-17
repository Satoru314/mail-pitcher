import { test, expect } from '@playwright/test';

const TEST_EMAIL = '9999999t@stu.kobe-u.ac.jp';

test.beforeEach(async ({ request }) => {
  // 各テスト前にモックKV/outboxをクリアして状態を独立させる
  await request.post('/api/debug/reset');
});

test('full onboarding: register via OTP, then receive a BEEF+ notification', async ({ page }) => {
  // 1. 登録フロー(実LINEなしでdebug:<userId>バイパスを使う)
  await page.goto('/debug/register');
  await page.getByLabel('メールアドレス').fill(TEST_EMAIL);
  await page.getByRole('button', { name: '確認コードを送る' }).click();

  await expect(page.getByText('デバッグ検出')).toBeVisible();
  const otp = await page.locator('code.font-bold').innerText();
  expect(otp).toMatch(/^\d{6}$/);

  await page.getByLabel('OTP').fill(otp);
  await page.getByRole('button', { name: '検証' }).click();

  await expect(page.getByText('✅ 登録完了')).toBeVisible();

  // 2. 登録完了pushがoutboxに積まれているか
  await page.goto('/debug/outbox');
  await expect(page.getByText('メール連携が完了しました')).toBeVisible();

  // 3. BEEF+からの更新通知メールをシミュレート → 登録済みなのでpush_okになるはず
  await page.goto('/debug/mail');
  await page.getByLabel(/^To/).fill(TEST_EMAIL);
  await page.getByRole('button', { name: 'このメールを受信させる' }).click();

  const resultPre = page.locator('pre').last();
  await expect(resultPre).toContainText('"outcome": "pushed"');
  await expect(resultPre).toContainText('"parsed": true');

  // 4. 通知本文がLINE outboxに積まれているか
  await page.goto('/debug/outbox');
  await expect(page.getByText('📚 BEEF+ 更新通知').first()).toBeVisible();
  await expect(page.getByText('情報基礎')).toBeVisible();
});

test('mail simulator reports "unregistered" for an email that was never registered', async ({ page }) => {
  await page.goto('/debug/mail');
  await page.getByLabel(/^To/).fill('nobody-registered@stu.kobe-u.ac.jp');
  await page.getByRole('button', { name: 'このメールを受信させる' }).click();

  const resultPre = page.locator('pre').last();
  await expect(resultPre).toContainText('"outcome": "unregistered"');
});

test('mail simulator rejects a sender that is not the allowed BEEF+ address', async ({ page }) => {
  await page.goto('/debug/mail');
  await page.getByLabel(/^From/).fill('someone-else@example.com');
  await page.getByRole('button', { name: 'このメールを受信させる' }).click();

  const resultPre = page.locator('pre').last();
  await expect(resultPre).toContainText('"outcome": "rejected_sender"');
});
