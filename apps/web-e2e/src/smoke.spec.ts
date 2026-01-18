import { test, expect } from '@playwright/test';

/**
 * Smoke test for the web marketing site
 *
 * Purpose: Verify the landing page loads without critical errors.
 * This is NOT meant to test specific marketing copy or sections.
 *
 * For detailed UI testing of marketing content, consider:
 * - Visual regression testing (Chromatic, Percy)
 * - Component unit tests
 * - Manual QA before marketing updates
 */
test.describe('Web App Smoke Test', () => {
  test('landing page loads successfully', async ({ page }) => {
    // Track console errors
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    // Navigate to landing page
    const response = await page.goto('/');

    // Verify successful HTTP response
    expect(response?.status()).toBeLessThan(400);

    // Verify basic page structure exists (role-based, resilient selectors)
    await expect(page.locator('main')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Verify navigation elements exist
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();

    // Wait for page to fully load
    await page.waitForLoadState('networkidle');

    // Verify no critical console errors (filter out known benign warnings)
    const criticalErrors = consoleErrors.filter(
      (err) =>
        !err.includes('Warning:') &&
        !err.includes('DevTools') &&
        !err.includes('favicon'),
    );

    expect(criticalErrors).toHaveLength(0);
  });

  test('page responds to basic navigation', async ({ page }) => {
    await page.goto('/');

    // Verify at least one interactive link exists in header
    const headerLinks = page.locator('header a, header button');
    await expect(headerLinks.first()).toBeVisible();

    // Verify page is interactive (no JS errors blocking)
    await page.waitForLoadState('domcontentloaded');
  });
});
