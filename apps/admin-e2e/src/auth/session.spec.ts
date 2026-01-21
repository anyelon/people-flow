/**
 * E2E Test Suite: Session Management (US2/US3)
 *
 * Tests session sharing, persistence, and termination.
 * Uses seeded TEST_USERS via fixtures where possible.
 *
 * Combines tests from:
 * - session-sharing.spec.ts (T079S)
 * - session-termination.spec.ts (T196)
 */

import { test, expect } from '@playwright/test';
import { LoginPageModel } from '../page-models/login-page-model';
import { TEST_USERS } from '../helpers';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';

test.describe('Session Management', () => {
  test.beforeEach(async ({ context }) => {
    // Clear cookies before each test for isolation
    await context.clearCookies();
  });

  test.describe('Session Sharing Across Apps', () => {
    test('session cookie is shared across localhost domain', async ({
      context,
    }) => {
      const adminPage = await context.newPage();
      const loginPage = new LoginPageModel(adminPage, ADMIN_URL);

      // Login on admin app
      await loginPage.goto();
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });
      await expect(adminPage).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });

      // Verify session cookie exists with correct properties
      const cookies = await context.cookies();
      const sessionCookie = cookies.find(
        (cookie) => cookie.name === 'session' && cookie.domain === 'localhost',
      );

      expect(sessionCookie).toBeDefined();
      expect(sessionCookie?.httpOnly).toBe(true);
      expect(sessionCookie?.domain).toBe('localhost');

      await adminPage.close();
    });

    // NOTE: This test is flaky when running with parallel workers due to
    // Next.js dev server load. Page loads correctly (verified in snapshots)
    // but Playwright timing issues prevent reliable element detection.
    // Works reliably with single worker (workers: 1).
    test.skip('session is shared across multiple tabs (same context)', async ({
      context,
    }) => {
      const tab1 = await context.newPage();
      const loginPage = new LoginPageModel(tab1, ADMIN_URL);

      // Login in tab1
      await loginPage.goto();
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });
      await expect(tab1).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });

      // Open tab2 within same context (shares cookies)
      const tab2 = await context.newPage();
      await tab2.goto(`${ADMIN_URL}/`);

      // Tab2 should be authenticated (no redirect to login)
      await expect(tab2).toHaveURL(`${ADMIN_URL}/`, { timeout: 5000 });
      // Wait for dashboard to load (may take longer under parallel execution)
      await expect(
        tab2.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible({ timeout: 10000 });

      await tab1.close();
      await tab2.close();
    });

    test('logout from admin app clears session cookie', async ({ context }) => {
      const adminPage = await context.newPage();
      const loginPage = new LoginPageModel(adminPage, ADMIN_URL);

      // Login
      await loginPage.goto();
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });
      await expect(adminPage).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });

      // Verify session cookie exists
      let cookies = await context.cookies();
      let sessionCookie = cookies.find(
        (cookie) => cookie.name === 'session' && cookie.domain === 'localhost',
      );
      expect(sessionCookie).toBeDefined();

      // Logout
      await adminPage.getByRole('button', { name: /logout/i }).click();
      await expect(adminPage).toHaveURL(`${ADMIN_URL}/login`, {
        timeout: 5000,
      });

      // Verify session cookie is cleared
      cookies = await context.cookies();
      sessionCookie = cookies.find(
        (cookie) => cookie.name === 'session' && cookie.domain === 'localhost',
      );
      expect(sessionCookie).toBeUndefined();

      await adminPage.close();
    });
  });

  test.describe('Session Persistence', () => {
    // NOTE: Flaky with parallel workers due to Next.js dev server load
    test.skip('session persists across page refreshes', async ({ context }) => {
      const adminPage = await context.newPage();
      const loginPage = new LoginPageModel(adminPage, ADMIN_URL);

      // Login
      await loginPage.goto();
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });
      await expect(adminPage).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });

      // Verify authenticated on dashboard
      await expect(
        adminPage.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();

      // Reload the page
      await adminPage.reload();

      // Verify still authenticated after reload
      await expect(adminPage).toHaveURL(`${ADMIN_URL}/`, { timeout: 5000 });
      await expect(
        adminPage.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();

      await adminPage.close();
    });
  });

  test.describe('Session Termination Across Tabs', () => {
    test('sign-out terminates session across multiple tabs', async ({
      context,
    }) => {
      // Create two tabs in the same context
      const tab1 = await context.newPage();
      const tab2 = await context.newPage();
      const loginPage = new LoginPageModel(tab1, ADMIN_URL);

      // Login in tab1
      await loginPage.goto();
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });
      await expect(tab1).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });

      // Navigate to dashboard in tab2 (should be authenticated via shared session)
      await tab2.goto(`${ADMIN_URL}/`);
      await expect(tab2).toHaveURL(`${ADMIN_URL}/`, { timeout: 5000 });
      await expect(
        tab2.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();

      // Sign out from tab1
      await tab1.getByRole('button', { name: /logout/i }).click();
      await expect(tab1).toHaveURL(`${ADMIN_URL}/login`, { timeout: 5000 });

      // Reload tab2 to trigger middleware check
      await tab2.reload();

      // Tab2 should redirect to login since session was revoked
      await expect(tab2).toHaveURL(`${ADMIN_URL}/login`, { timeout: 5000 });

      await tab1.close();
      await tab2.close();
    });

    test('cannot access protected routes after session termination', async ({
      context,
    }) => {
      const page = await context.newPage();
      const loginPage = new LoginPageModel(page, ADMIN_URL);

      // Login
      await loginPage.goto();
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });
      await expect(page).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });

      // Sign out
      await page.getByRole('button', { name: /logout/i }).click();
      await expect(page).toHaveURL(`${ADMIN_URL}/login`, { timeout: 5000 });

      // Try to access various protected routes
      const protectedRoutes = ['/', '/profile', '/people', '/jobs', '/system'];

      for (const route of protectedRoutes) {
        await page.goto(`${ADMIN_URL}${route}`);
        // Should redirect to login for all protected routes
        await expect(page).toHaveURL(`${ADMIN_URL}/login`, { timeout: 5000 });
      }

      await page.close();
    });
  });

  test.describe('Multi-Device Session Termination', () => {
    // TODO: Multi-device session revocation requires backend implementation
    // Firebase session cookies are per-browser and not automatically revoked
    // across all devices. This would require:
    // 1. Backend session tracking (Redis/DB)
    // 2. Logout endpoint to revoke all user sessions
    // 3. Middleware to check session validity against backend store
    test.skip('sign-out from one device terminates all sessions', async ({
      browser,
    }) => {
      // Create two separate contexts (simulating two different devices/browsers)
      const context1 = await browser.newContext();
      const context2 = await browser.newContext();

      const device1 = await context1.newPage();
      const device2 = await context2.newPage();

      const loginPage1 = new LoginPageModel(device1, ADMIN_URL);
      const loginPage2 = new LoginPageModel(device2, ADMIN_URL);

      // Login from device1
      await loginPage1.goto();
      await loginPage1.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });
      await expect(device1).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });

      // Login from device2 (same user)
      await loginPage2.goto();
      await loginPage2.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });
      await expect(device2).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });

      // Verify both devices are authenticated
      await expect(
        device1.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();
      await expect(
        device2.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();

      // Sign out from device1
      await device1.getByRole('button', { name: /logout/i }).click();
      await expect(device1).toHaveURL(`${ADMIN_URL}/login`, { timeout: 5000 });

      // Wait for Firebase token revocation to propagate
      await device2.waitForTimeout(1000);

      // Reload device2 to trigger middleware check
      await device2.reload();

      // Device2 should redirect to login since all refresh tokens were revoked
      await expect(device2).toHaveURL(`${ADMIN_URL}/login`, { timeout: 5000 });

      // Cleanup
      await device1.close();
      await device2.close();
      await context1.close();
      await context2.close();
    });
  });

  test.describe('New Session After Termination', () => {
    test('new sign-in works after session termination', async ({ context }) => {
      const page = await context.newPage();
      const loginPage = new LoginPageModel(page, ADMIN_URL);

      // Login
      await loginPage.goto();
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });
      await expect(page).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });

      // Sign out
      await page.getByRole('button', { name: /logout/i }).click();
      await expect(page).toHaveURL(`${ADMIN_URL}/login`, { timeout: 5000 });

      // Sign in again (should create new session)
      await loginPage.goto();
      await loginPage.login({
        email: TEST_USERS.REGULAR.email,
        password: TEST_USERS.REGULAR.password,
      });

      // Verify successful sign-in with new session
      await expect(page).toHaveURL(`${ADMIN_URL}/`, { timeout: 10000 });
      await expect(
        page.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();

      // Verify new session cookie exists
      const cookies = await context.cookies();
      const sessionCookie = cookies.find(
        (cookie) => cookie.name === 'session' && cookie.domain === 'localhost',
      );
      expect(sessionCookie).toBeDefined();
      expect(sessionCookie?.httpOnly).toBe(true);

      await page.close();
    });
  });
});
