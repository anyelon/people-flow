/**
 * E2E Test Suite: User Sign In (US2)
 *
 * Tests login functionality with seeded TEST_USERS.
 * Uses LoginPageModel for all page interactions.
 *
 * Key behaviors tested:
 * - Navigation to login page
 * - Form validation
 * - Authentication with valid/invalid credentials
 * - Route protection for unauthenticated users
 * - Redirect behavior after login
 */

import { test, expect } from '@playwright/test';
import { LoginPageModel } from '../page-models/login-page-model';
import { TEST_USERS } from '../helpers';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';

test.describe('User Sign In (US2)', () => {
  test.beforeEach(async ({ page, context }) => {
    // Clear cookies and localStorage before each test for isolation
    await context.clearCookies();
    await page.goto(ADMIN_URL);
    await page.evaluate(() => localStorage.clear());
  });

  test.describe('Navigation', () => {
    test('navigates from landing page to login via Login link', async ({
      page,
    }) => {
      const loginPage = new LoginPageModel(page, ADMIN_URL);

      // Go to admin URL (should redirect to login or have login link)
      await page.goto(ADMIN_URL);

      // Navigate to login page
      await loginPage.goto();

      // Verify we're on the login page
      await expect(loginPage.heading).toBeVisible();
      await expect(loginPage.emailInput).toBeVisible();
      await expect(loginPage.passwordInput).toBeVisible();
    });
  });

  test.describe('Form Validation', () => {
    test('validates email format with HTML5 validation', async ({ page }) => {
      const loginPage = new LoginPageModel(page, ADMIN_URL);
      await loginPage.goto();

      // Try to submit with invalid email
      await loginPage.emailInput.fill('invalid-email');
      await loginPage.passwordInput.fill('password123');
      await loginPage.submit();

      // HTML5 validation should prevent submission
      // The form should still be on the login page
      await expect(page).toHaveURL(/\/login/);
    });
  });

  test.describe('Authentication', () => {
    test('shows error for invalid credentials', async ({ page }) => {
      const loginPage = new LoginPageModel(page, ADMIN_URL);
      await loginPage.goto();

      // Attempt login with non-existent user
      await loginPage.login({
        email: 'nonexistent@example.com',
        password: 'WrongPassword123!',
      });

      // Should show error message
      await loginPage.expectError();
    });

    test('successfully logs in with seeded regular user', async ({ page }) => {
      const loginPage = new LoginPageModel(page, ADMIN_URL);
      await loginPage.goto();

      // Login with seeded regular user
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });

      // Should redirect to dashboard
      await expect(page).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });
      await expect(
        page.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();
    });

    test('successfully logs in with seeded admin user', async ({ page }) => {
      const loginPage = new LoginPageModel(page, ADMIN_URL);
      await loginPage.goto();

      // Login with seeded admin user
      await loginPage.login({
        email: TEST_USERS.ADMIN.email,
        password: TEST_USERS.ADMIN.password,
      });

      // Should redirect to dashboard
      await expect(page).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });
      await expect(
        page.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();
    });
  });

  test.describe('Route Protection', () => {
    test('redirects unauthenticated users to login', async ({ page }) => {
      // Try to access protected route without authentication
      await page.goto(`${ADMIN_URL}/profile`);

      // Should redirect to login
      await expect(page).toHaveURL(/\/login/);
    });

    test('redirects authenticated users away from login page', async ({
      page,
    }) => {
      const loginPage = new LoginPageModel(page, ADMIN_URL);
      await loginPage.goto();

      // First, login
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });
      await expect(page).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });

      // Try to access login page while authenticated
      await page.goto(`${ADMIN_URL}/login`);

      // Should redirect to dashboard
      await expect(page).toHaveURL(`${ADMIN_URL}/`);
    });

    test('allows access to all protected routes when authenticated', async ({
      page,
    }) => {
      const loginPage = new LoginPageModel(page, ADMIN_URL);
      await loginPage.goto();

      // First, login
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });
      await expect(page).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });

      // Navigate to various protected routes
      const protectedRoutes = ['/profile', '/people'];

      for (const route of protectedRoutes) {
        await page.goto(`${ADMIN_URL}${route}`);
        // Should NOT redirect to login
        await expect(page).not.toHaveURL(/\/login/);
      }
    });
  });

  test.describe('Navigation Links', () => {
    test('sign up link navigates to signup page', async ({ page }) => {
      const loginPage = new LoginPageModel(page, ADMIN_URL);
      await loginPage.goto();

      await loginPage.clickSignUpLink();

      await expect(page).toHaveURL(/\/signup/);
    });
  });
});
