/**
 * E2E Test Suite: User Sign Out (US3)
 *
 * Tests user logout functionality using auth fixtures.
 * Uses seeded TEST_USERS via fixtures (faster, more reliable).
 *
 * Uses mandatory Page Object Model pattern and Playwright fixtures.
 */

import { test, expect } from '../fixtures/auth-fixtures';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';

test.describe('User Sign Out (US3)', () => {
  test.describe('Logout Button', () => {
    test('logout button is visible when authenticated', async ({
      loggedInPage,
    }) => {
      // User is already logged in via fixture
      const logoutButton = loggedInPage.getByRole('button', {
        name: /logout/i,
      });
      await expect(logoutButton).toBeVisible();
    });
  });

  test.describe('Logout Flow', () => {
    test('clicking logout redirects to login page', async ({
      loggedInPage,
    }) => {
      // Act: Click logout button
      await loggedInPage.getByRole('button', { name: /logout/i }).click();

      // Assert: Should redirect to login page
      await expect(loggedInPage).toHaveURL(`${ADMIN_URL}/login`, {
        timeout: 5000,
      });
      await expect(
        loggedInPage.getByRole('heading', { name: /welcome back/i }),
      ).toBeVisible();
    });

    test('session is terminated after logout', async ({ loggedInPage }) => {
      // Act: Logout
      await loggedInPage.getByRole('button', { name: /logout/i }).click();
      await expect(loggedInPage).toHaveURL(`${ADMIN_URL}/login`, {
        timeout: 5000,
      });

      // Assert: Trying to access protected route should redirect to login
      await loggedInPage.goto(`${ADMIN_URL}/`);
      await expect(loggedInPage).toHaveURL(`${ADMIN_URL}/login`, {
        timeout: 5000,
      });

      // Assert: Trying to access profile page should also redirect to login
      await loggedInPage.goto(`${ADMIN_URL}/profile`);
      await expect(loggedInPage).toHaveURL(`${ADMIN_URL}/login`, {
        timeout: 5000,
      });
    });

    test('logout clears user data from navigation', async ({
      loggedInPage,
    }) => {
      // Verify user name is visible before logout
      await expect(
        loggedInPage.getByText(/Regular User|Admin User/i),
      ).toBeVisible();

      // Act: Logout
      await loggedInPage.getByRole('button', { name: /logout/i }).click();
      await expect(loggedInPage).toHaveURL(`${ADMIN_URL}/login`, {
        timeout: 5000,
      });

      // Assert: User name should not be visible on login page
      await expect(
        loggedInPage.getByText(/Regular User|Admin User/i),
      ).not.toBeVisible();
    });
  });

  test.describe('Re-authentication', () => {
    test('can sign in again after signing out', async ({
      loggedInPage,
      loginPage,
    }) => {
      // Ensure page is fully loaded before attempting logout
      await expect(
        loggedInPage.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible({ timeout: 10000 });

      // Logout first
      await loggedInPage.getByRole('button', { name: /logout/i }).click();
      await expect(loggedInPage).toHaveURL(`${ADMIN_URL}/login`, {
        timeout: 5000,
      });

      // Sign in again with the same credentials
      await loginPage.goto();
      const { TEST_USERS } = await import('../helpers');
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });

      // Assert: Should successfully sign in and redirect to dashboard
      await expect(loggedInPage).toHaveURL(`${ADMIN_URL}/`, {
        timeout: 10000,
      });
      await expect(
        loggedInPage.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();
    });
  });
});
