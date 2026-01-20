import { test, expect } from '@playwright/test';

/**
 * E2E tests for user sign-out functionality (T195)
 *
 * Tests the complete sign-out flow from the admin application.
 * Validates that users can successfully sign out, sessions are terminated,
 * and users are redirected to the login page.
 *
 * Covers:
 * - Sign-out button visibility and functionality
 * - Session termination after sign-out
 * - Redirect behavior after sign-out
 * - Re-authentication after sign-out
 */

test.describe('Sign Out Flow', () => {
  // Generate unique test user for each test run
  // Uses timestamp + random string to ensure uniqueness even with parallel execution
  const generateTestUser = () => ({
    firstName: 'SignOut',
    lastName: 'Test',
    email: `signout.e2e.${Date.now()}.${Math.random().toString(36).substring(2, 9)}@example.com`,
    password: 'SignOutPass123!',
  });

  test.beforeEach(async ({ page, context }) => {
    // Clear cookies and localStorage before each test
    await context.clearCookies();
    await page.goto('http://localhost:3001');
    await page.evaluate(() => localStorage.clear());
  });

  test('logout button is visible when authenticated', async ({ page }) => {
    const testUser = generateTestUser();

    // Arrange: Create account and login
    await page.goto('http://localhost:3001/signup');
    await page.getByLabel(/first name/i).fill(testUser.firstName);
    await page.getByLabel(/last name/i).fill(testUser.lastName);
    await page.getByLabel('Email').fill(testUser.email);
    await page.getByLabel('Password', { exact: true }).fill(testUser.password);
    await page.getByLabel(/confirm password/i).fill(testUser.password);
    await page.getByRole('button', { name: /create account/i }).click();

    // Wait for redirect to profile
    await expect(page).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });

    // Assert: Logout button should be visible
    const logoutButton = page.getByRole('button', { name: /logout/i });
    await expect(logoutButton).toBeVisible();
  });

  test('clicking logout redirects to login page', async ({ page }) => {
    const testUser = generateTestUser();

    // Arrange: Create account and login
    await page.goto('http://localhost:3001/signup');
    await page.getByLabel(/first name/i).fill(testUser.firstName);
    await page.getByLabel(/last name/i).fill(testUser.lastName);
    await page.getByLabel('Email').fill(testUser.email);
    await page.getByLabel('Password', { exact: true }).fill(testUser.password);
    await page.getByLabel(/confirm password/i).fill(testUser.password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });

    // Act: Click logout button
    await page.getByRole('button', { name: /logout/i }).click();

    // Assert: Should redirect to login page
    await expect(page).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });
    await expect(
      page.getByRole('heading', { name: /welcome back/i }),
    ).toBeVisible();
  });

  test('session is terminated after logout', async ({ page }) => {
    const testUser = generateTestUser();

    // Arrange: Create account and login
    await page.goto('http://localhost:3001/signup');
    await page.getByLabel(/first name/i).fill(testUser.firstName);
    await page.getByLabel(/last name/i).fill(testUser.lastName);
    await page.getByLabel('Email').fill(testUser.email);
    await page.getByLabel('Password', { exact: true }).fill(testUser.password);
    await page.getByLabel(/confirm password/i).fill(testUser.password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });

    // Act: Logout
    await page.getByRole('button', { name: /logout/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });

    // Assert: Trying to access protected route should redirect to login
    await page.goto('http://localhost:3001/');
    await expect(page).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });

    // Assert: Trying to access profile page should also redirect to login
    await page.goto('http://localhost:3001/profile');
    await expect(page).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });
  });

  test('can sign in again after signing out', async ({ page }) => {
    const testUser = generateTestUser();

    // Arrange: Create account
    await page.goto('http://localhost:3001/signup');
    await page.getByLabel(/first name/i).fill(testUser.firstName);
    await page.getByLabel(/last name/i).fill(testUser.lastName);
    await page.getByLabel('Email').fill(testUser.email);
    await page.getByLabel('Password', { exact: true }).fill(testUser.password);
    await page.getByLabel(/confirm password/i).fill(testUser.password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });

    // Act: Logout
    await page.getByRole('button', { name: /logout/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });

    // Act: Sign in again with same credentials
    await page.getByLabel('Email').fill(testUser.email);
    await page.getByLabel('Password').fill(testUser.password);
    await page.getByRole('button', { name: /sign in/i }).click();

    // Assert: Should successfully sign in and redirect to dashboard
    await expect(page).toHaveURL('http://localhost:3001/', {
      timeout: 10000,
    });
    await expect(
      page.getByRole('heading', { name: /dashboard/i }),
    ).toBeVisible();
    await expect(
      page.getByText(`${testUser.firstName} ${testUser.lastName}`),
    ).toBeVisible();
  });

  test('logout clears user data from navigation', async ({ page }) => {
    const testUser = generateTestUser();

    // Arrange: Create account and login
    await page.goto('http://localhost:3001/signup');
    await page.getByLabel(/first name/i).fill(testUser.firstName);
    await page.getByLabel(/last name/i).fill(testUser.lastName);
    await page.getByLabel('Email').fill(testUser.email);
    await page.getByLabel('Password', { exact: true }).fill(testUser.password);
    await page.getByLabel(/confirm password/i).fill(testUser.password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });

    // Verify user name is visible before logout
    await expect(
      page.getByText(`${testUser.firstName} ${testUser.lastName}`),
    ).toBeVisible();

    // Act: Logout
    await page.getByRole('button', { name: /logout/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });

    // Assert: User name should not be visible on login page
    await expect(
      page.getByText(`${testUser.firstName} ${testUser.lastName}`),
    ).not.toBeVisible();
  });
});
