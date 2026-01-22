/**
 * Playwright Auth Fixtures
 *
 * Provides pre-authenticated page fixtures for E2E tests.
 * Use these fixtures to avoid repetitive login code in tests.
 *
 * @example
 * import { test, expect } from '../fixtures/auth-fixtures';
 *
 * test('admin can view RBAC page', async ({ adminPage }) => {
 *   // adminPage is already logged in as admin user
 *   await adminPage.goto('/rbac');
 *   await expect(adminPage.getByRole('heading', { name: /rbac/i })).toBeVisible();
 * });
 */

import { test as base, Page, expect } from '@playwright/test';
import { LoginPageModel } from '../page-models/login-page-model';
import { TEST_USERS } from '../helpers';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';

/**
 * Auth fixture types
 */
type AuthFixtures = {
  /** Page logged in as regular user */
  loggedInPage: Page;
  /** Page logged in as admin user */
  adminPage: Page;
  /** Login page model instance (not logged in) */
  loginPage: LoginPageModel;
};

/**
 * Extended test function with auth fixtures
 */
export const test = base.extend<AuthFixtures>({
  /**
   * Fixture: Page logged in as regular user
   *
   * Use when testing features available to standard authenticated users.
   */
  loggedInPage: async ({ page }, use) => {
    const loginPage = new LoginPageModel(page, ADMIN_URL);
    await loginPage.goto();
    await loginPage.login({
      email: TEST_USERS.REGULAR.email,
      password: TEST_USERS.REGULAR.password,
    });
    // Wait for redirect to dashboard after login
    await page.waitForURL(`${ADMIN_URL}/`, { timeout: 15000 });
    await use(page);
  },

  /**
   * Fixture: Page logged in as admin user
   *
   * Use when testing admin-only features (RBAC management, etc.)
   */
  adminPage: async ({ page }, use) => {
    const loginPage = new LoginPageModel(page, ADMIN_URL);
    await loginPage.goto();
    await loginPage.login({
      email: TEST_USERS.ADMIN.email,
      password: TEST_USERS.ADMIN.password,
    });
    // Wait for redirect to dashboard after login
    await page.waitForURL(`${ADMIN_URL}/`, { timeout: 15000 });
    await use(page);
  },

  /**
   * Fixture: Login page model (not logged in)
   *
   * Use when testing login page functionality or starting from unauthenticated state.
   */
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPageModel(page, ADMIN_URL);
    await use(loginPage);
  },
});

export { expect };
