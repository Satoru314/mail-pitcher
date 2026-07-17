import { test, expect } from '@playwright/test';

test('parser debug tool parses the sample text and shows a LINE preview', async ({ page }) => {
  await page.goto('/debug/parser');
  await expect(page.getByRole('heading', { name: 'パーサー動作確認' })).toBeVisible();

  await page.getByRole('button', { name: 'パース実行' }).click();

  await expect(page.getByText('LINE通知プレビュー')).toBeVisible();
  const preview = page.locator('pre').first();
  await expect(preview).toContainText('📚 BEEF+ 更新通知');
  await expect(preview).toContainText('情報基礎');
  await expect(preview).toContainText('📄'); // 資料アイコン
  await expect(preview).toContainText('📢'); // お知らせアイコン(未知タイトルではなく既知種別)
  await expect(preview).toContainText('月3'); // 曜日時限の短縮
});

test('parser debug tool reports failure for text with no course blocks', async ({ page }) => {
  await page.goto('/debug/parser');
  const textarea = page.locator('textarea');
  await textarea.fill('これはBEEF+のフォーマットではない本文です。');
  await page.getByRole('button', { name: 'パース実行' }).click();

  await expect(page.getByText(/パース失敗/)).toBeVisible();
});
