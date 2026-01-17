import { test, expect } from '@playwright/test';

test('redirects to login and shows welcome message', async ({ page }) => {
  // Navigate to root - should redirect to login for unauthenticated users
  await page.goto('/');

  // Expect to be redirected to login page
  await expect(page).toHaveURL(/\/login/);

  // Expect login page heading
  await expect(
    page.getByRole('heading', { name: /welcome back/i }),
  ).toBeVisible();
});
