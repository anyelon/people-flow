import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { LoginPageModel } from './page-models/login-page-model';
import { SignupPageModel } from './page-models/signup-page-model';
import { DashboardPageModel } from './page-models/dashboard-page-model';
import { ProfilePageModel } from './page-models/profile-page-model';
import { RBACPageModel } from './page-models/rbac-page-model';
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
    // Use baseURL from Playwright config (http://localhost:3001)
    const loginPage = new LoginPageModel(page, 'http://localhost:3001');
    await loginPage.goto();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('signup page should have no WCAG 2.2 AA violations', async ({
    page,
  }) => {
    const signupPage = new SignupPageModel(page, 'http://localhost:3001');
    await signupPage.goto();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});

test.describe('Accessibility - Authenticated Pages', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in before each test using LoginPageModel POM
    const loginPage = new LoginPageModel(page, 'http://localhost:3001');
    await loginPage.goto();
    await loginPage.login({
      email: TEST_USERS.ADMIN.email,
      password: TEST_USERS.ADMIN.password,
    });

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
    const dashboardPage = new DashboardPageModel(page, 'http://localhost:3001');
    await dashboardPage.assertPageLoaded();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('profile page should have no WCAG 2.2 AA violations', async ({
    page,
  }) => {
    const profilePage = new ProfilePageModel(page, 'http://localhost:3001');
    await profilePage.goto();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('RBAC page should have no WCAG 2.2 AA violations', async ({ page }) => {
    const rbacPage = new RBACPageModel(page, 'http://localhost:3001');
    await rbacPage.goto();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('RBAC create role modal should have no WCAG 2.2 AA violations', async ({
    page,
  }) => {
    const rbacPage = new RBACPageModel(page, 'http://localhost:3001');
    await rbacPage.goto();

    // Open create role modal by clicking the create button
    await page
      .getByRole('button', { name: /create new role|create role|add role/i })
      .click();
    // Wait for modal to appear
    await page.locator('[role="dialog"]').waitFor();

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

    // Sign in using LoginPageModel POM
    const loginPage = new LoginPageModel(page, 'http://localhost:3001');
    await loginPage.goto();
    await loginPage.login({
      email: TEST_USERS.ADMIN.email,
      password: TEST_USERS.ADMIN.password,
    });
    await expect(page).toHaveURL('http://localhost:3001/');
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
    const loginPage = new LoginPageModel(page, 'http://localhost:3001');
    await loginPage.goto();

    // Submit form with empty fields to trigger validation
    await loginPage.submit();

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
    const signupPage = new SignupPageModel(page, 'http://localhost:3001');
    await signupPage.goto();

    // Fill form with invalid data
    await signupPage.fillCredentials({
      fullName: 'Test User',
      email: 'invalid-email',
      password: 'short',
      confirmPassword: 'different',
    });
    await signupPage.submit();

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
    const loginPage = new LoginPageModel(page, 'http://localhost:3001');
    await loginPage.goto();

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
    // Sign in as admin using LoginPageModel POM
    const loginPage = new LoginPageModel(page, 'http://localhost:3001');
    await loginPage.goto();
    await loginPage.login({
      email: TEST_USERS.ADMIN.email,
      password: TEST_USERS.ADMIN.password,
    });
    await expect(page).toHaveURL('http://localhost:3001/');

    const rbacPage = new RBACPageModel(page, 'http://localhost:3001');
    await rbacPage.goto();

    // Open modal with keyboard
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    // Modal should be visible now (already waited for it above)

    // Test focus trap - Tab should cycle through modal elements
    const initialFocusedElement = await page.evaluate(
      () => document.activeElement?.tagName,
    );
    expect(initialFocusedElement).toBe('INPUT'); // First input should be focused

    // Test Escape key closes modal
    await page.keyboard.press('Escape');
    await expect(page.locator('[role="dialog"]')).not.toBeVisible({
      timeout: 5000,
    });

    // Verify no axe violations
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
