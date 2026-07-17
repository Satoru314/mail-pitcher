import { test, expect } from '@playwright/test';

test('home page shows links to liff / setup / debug', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Beef通知くん' })).toBeVisible();
  await expect(page.getByRole('link', { name: '/liff' })).toBeVisible();
  await expect(page.getByRole('link', { name: '/setup' })).toBeVisible();
  await expect(page.getByRole('link', { name: '/debug' })).toBeVisible();
});

test('setup page shows forwarding instructions with allowed sender and inbox address', async ({ page }) => {
  await page.goto('/setup');
  await expect(page.getByRole('heading', { name: '転送設定(最後のステップ)' })).toBeVisible();
  await expect(page.getByText('noreply@beefplus.center.kobe-u.ac.jp')).toBeVisible();
  await expect(page.getByText(/inbox@/)).toBeVisible();
});

test('liff page falls back gracefully when LIFF_ID is not a real LINE app (dev config)', async ({ page }) => {
  // ダミーのNEXT_PUBLIC_LIFF_IDではLINE側のinit()自体が失敗するため、
  // liffのグローバルステートは "error-init" になる。これは想定通りの挙動
  // (実際のLIFF IDが設定されていれば "error-outside" 画面になる)。
  await page.goto('/liff');
  await expect(page.getByRole('heading', { name: 'Beef通知くん 登録' })).toBeVisible();
  await expect(page.getByText('読み込みに失敗しました。トークに戻って開き直してください。')).toBeVisible();
});
