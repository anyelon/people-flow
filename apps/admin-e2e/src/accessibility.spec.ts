import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { LoginPageModel } from './page-models/login-page-model';
import { TEST_USERS } from './helpers/firebase-test-utils';

/**
 * Accessibility Testing Suite
 *
 * Uses axe-core to verify WCAG 2.2 AA compliance across key pages.
 * Tests for common accessibility issues:
 * - Color contrast
 * - Keyboard navigation
 * - ARIA attributes
 * - Form labels
 * - Semantic HTML
 * - Focus management
 *
 * Uses Page Object Model pattern for maintainable selectors.
 */

test.describe('Accessibility - Public Pages', () => {
  test('login page should have no WCAG 2.2 AA violations', async ({ page }) => {
    const loginPage = new LoginPageModel(page, '');
    await loginPage.goto();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('signup page should have no WCAG 2.2 AA violations', async ({
    page,
  }) => {
    await page.goto('/signup');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});

test.describe('Accessibility - Authenticated Pages', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in before each test using direct page interactions (like auth-flow tests)
    await page.goto('http://localhost:3001/login');
    await page.getByLabel(/email/i).fill(TEST_USERS.ADMIN.email);
    await page.getByLabel(/password/i).fill(TEST_USERS.ADMIN.password);
    await page.getByRole('button', { name: /sign in|log in/i }).click();

    // Wait for redirect to dashboard
    try {
      await expect(page).toHaveURL('http://localhost:3001/', {
        timeout: 10000,
      });
    } catch (error) {
      // If login failed, check for error messages
      const errorMsg = await page
        .locator('#login-error')
        .textContent()
        .catch(() => null);
      throw new Error(
        `Login failed. Error message: "${errorMsg}" URL: ${page.url()}`,
      );
    }
  });

  test('dashboard page should have no WCAG 2.2 AA violations', async ({
    page,
  }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('profile page should have no WCAG 2.2 AA violations', async ({
    page,
  }) => {
    await page.goto('/profile');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('RBAC page should have no WCAG 2.2 AA violations', async ({ page }) => {
    await page.goto('/rbac');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('RBAC create role modal should have no WCAG 2.2 AA violations', async ({
    page,
  }) => {
    await page.goto('/rbac');

    // Open create role modal
    await page.click('button:has-text("Create New Role")');

    // Wait for modal to appear
    await page.waitForSelector('[role="dialog"]');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});

test.describe('Accessibility - Mobile Navigation', () => {
  test.beforeEach(async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Sign in
    await page.goto('/login');
    await page.fill('input[type="email"]', 'admin@example.com');
    await page.fill('input[type="password"]', 'Admin@1234');
    await page.click('button[type="submit"]');
    await page.waitForURL('/');
  });

  test('mobile navigation menu should have no WCAG 2.2 AA violations', async ({
    page,
  }) => {
    // Open mobile menu
    await page.click('button[aria-label*="menu"]');

    // Wait for menu to be visible
    await page.waitForSelector('aside', { state: 'visible' });

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});

test.describe('Accessibility - Error States', () => {
  test('login form with validation errors should have no WCAG 2.2 AA violations', async ({
    page,
  }) => {
    await page.goto('/login');

    // Submit form with empty fields to trigger validation
    await page.click('button[type="submit"]');

    // Wait for error messages to appear
    await page
      .waitForSelector('[role="alert"]', { timeout: 5000 })
      .catch(() => {
        // Error message might not appear for HTML5 validation
        // Continue with the test anyway
      });

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('signup form with validation errors should have no WCAG 2.2 AA violations', async ({
    page,
  }) => {
    await page.goto('/signup');

    // Fill form with invalid data
    await page.fill('input#email', 'invalid-email');
    await page.fill('input#password', 'short');
    await page.fill('input#confirmPassword', 'different');
    await page.click('button[type="submit"]');

    // Wait for error messages
    await page.waitForTimeout(500);

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});

test.describe('Accessibility - Keyboard Navigation', () => {
  test('login page keyboard navigation should be accessible', async ({
    page,
  }) => {
    await page.goto('/login');

    // Test Tab navigation
    await page.keyboard.press('Tab'); // Focus first input (email)
    await expect(page.locator('input[type="email"]')).toBeFocused();

    await page.keyboard.press('Tab'); // Focus second input (password)
    await expect(page.locator('input[type="password"]')).toBeFocused();

    await page.keyboard.press('Tab'); // Focus submit button
    await expect(page.locator('button[type="submit"]')).toBeFocused();

    // Verify no axe violations
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('RBAC modal keyboard navigation should be accessible', async ({
    page,
  }) => {
    // Sign in as admin
    await page.goto('/login');
    await page.fill('input[type="email"]', 'admin@example.com');
    await page.fill('input[type="password"]', 'Admin@1234');
    await page.click('button[type="submit"]');
    await page.waitForURL('/');

    await page.goto('/rbac');

    // Open modal with keyboard
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    // Wait for modal
    await page.waitForSelector('[role="dialog"]');

    // Test focus trap - Tab should cycle through modal elements
    const initialFocusedElement = await page.evaluate(
      () => document.activeElement?.tagName,
    );
    expect(initialFocusedElement).toBe('INPUT'); // First input should be focused

    // Test Escape key closes modal
    await page.keyboard.press('Escape');
    await expect(page.locator('[role="dialog"]')).not.toBeVisible();

    // Verify no axe violations
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
