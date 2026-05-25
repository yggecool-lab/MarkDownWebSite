import { expect, test } from '@playwright/test';

test('admin login page renders', async ({ page }) => {
  await page.goto('/admin/login');
  await expect(page.getByText('管理员登录')).toBeVisible();
});
