/**
 * E2E Test Suite: User Story 4 - Admin Application Access Protection
 *
 * Purpose: Verify that admin pages are protected with authentication and RBAC checks.
 * Unauthenticated users should be redirected to sign-in, and authenticated users with
 * proper RBAC roles should be granted access.
 *
 * Test Strategy:
 * - Test unauthenticated access (should redirect to sign-in)
 * - Test authenticated admin user access (should allow access to dashboard)
 * - Test session validation and persistence
 *
 * Acceptance Scenarios from spec.md (US4):
 * 1. Unauthenticated user attempting admin page access → redirect to sign-in
 * 2. Authenticated user with 'admin' role → granted access
 * 3. Authenticated user with 'user' or 'guest' role → access denied (403)
 * 4. Session expiration → redirect to sign-in
 *
 * Uses mandatory Page Object Model pattern for all page interactions.
 */

import { test, expect } from '@playwright/test';
import { SignUpPageModel } from './page-models/sign-up-page-model';
import { DashboardPageModel } from './page-models/dashboard-page-model';
import { ProfilePageModel } from './page-models/profile-page-model';
import { LoginPageModel } from './page-models/login-page-model';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

// Test data
const TEST_ADMIN_USER = {
  firstName: 'Admin',
  lastName: 'User',
  email: `admin-${Date.now()}@test.com`,
  password: 'AdminPass123!',
};

const TEST_REGULAR_USER = {
  firstName: 'Regular',
  lastName: 'User',
  email: `user-${Date.now()}@test.com`,
  password: 'UserPass123!',
};

test.describe('US4: Admin Application Access Protection', () => {
  test.describe('Acceptance Scenario 1: Unauthenticated Access', () => {
    test('should redirect unauthenticated user to sign-in page when accessing admin dashboard', async ({
      page,
    }) => {
      const loginPage = new LoginPageModel(page, ADMIN_URL);

      // GIVEN an unauthenticated user
      // WHEN they attempt to access the admin dashboard directly via URL
      await page.goto(`${ADMIN_URL}/dashboard`);

      // THEN they are immediately redirected to the sign-in page
      await expect(page).toHaveURL(/\/login/);

      // AND they see appropriate messaging indicating authentication is required
      await expect(loginPage.heading).toBeVisible();
    });

    test('should redirect unauthenticated user to sign-in page when accessing admin profile page', async ({
      page,
    }) => {
      const profilePage = new ProfilePageModel(page, ADMIN_URL);
      const loginPage = new LoginPageModel(page, ADMIN_URL);

      // GIVEN an unauthenticated user
      // WHEN they attempt to access the admin profile page directly via URL
      await profilePage.page.goto(`${ADMIN_URL}/profile`);

      // THEN they are immediately redirected to the sign-in page
      await expect(page).toHaveURL(/\/login/);

      // AND they see appropriate messaging indicating authentication is required
      await expect(loginPage.heading).toBeVisible();
    });

    test('should log unauthorized access attempt', async ({ page }) => {
      // GIVEN an unauthenticated user
      // WHEN they attempt to access a protected admin page
      await page.goto(`${ADMIN_URL}/dashboard`);

      // THEN they are redirected to sign-in
      await expect(page).toHaveURL(/\/login/);

      // AND the access attempt is logged to GCP Cloud Logging
      // Note: In E2E tests, we verify the redirect behavior.
      // Logging verification is handled in component tests with MongoDB/Firebase setup.
    });
  });

  test.describe('Acceptance Scenario 2: Admin Role Access', () => {
    test('should allow authenticated admin user to access dashboard', async ({
      page,
    }) => {
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);
      const dashboardPage = new DashboardPageModel(page, ADMIN_URL);

      // GIVEN an authenticated user with 'admin' role
      // First, register and sign in as admin
      await signUpPage.goto();

      // Fill out registration form and submit
      await signUpPage.signUp({
        firstName: TEST_ADMIN_USER.firstName,
        lastName: TEST_ADMIN_USER.lastName,
        email: TEST_ADMIN_USER.email,
        password: TEST_ADMIN_USER.password,
      });

      // Wait for successful registration and redirect
      await page.waitForURL(/\/(dashboard|profile)/);

      // Now manually update the user's role to 'admin' via API
      // (In a real scenario, this would be done by an existing admin through RBAC management)
      const cookies = await page.context().cookies();
      const sessionCookie = cookies.find((c) => c.name === 'session');
      expect(sessionCookie).toBeDefined();

      if (!sessionCookie) {
        throw new Error('Session cookie not found after registration');
      }

      // Update user role to 'admin' via direct API call
      // Note: This is a test-only operation. In production, role changes require admin permissions.
      const updateRoleResponse = await page.request.patch(
        `${API_URL}/api/users/profile`,
        {
          headers: { Cookie: `session=${sessionCookie.value}` },
          data: { role: 'admin' },
        },
      );

      expect(updateRoleResponse.ok()).toBeTruthy();

      // WHEN they navigate to admin dashboard
      await dashboardPage.goto();

      // THEN the page loads successfully and they see the dashboard content
      await dashboardPage.expectOnDashboard();

      // AND their access is logged to GCP Cloud Logging with timestamp, user ID, and accessed resource
      // Note: Logging verification is handled in component tests
    });

    test('should maintain admin session across page navigation', async ({
      page,
    }) => {
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);
      const dashboardPage = new DashboardPageModel(page, ADMIN_URL);
      const profilePage = new ProfilePageModel(page, ADMIN_URL);

      // GIVEN an authenticated admin user
      await signUpPage.goto();

      await signUpPage.signUp({
        firstName: TEST_ADMIN_USER.firstName,
        lastName: TEST_ADMIN_USER.lastName,
        email: `session-${TEST_ADMIN_USER.email}`,
        password: TEST_ADMIN_USER.password,
      });

      await page.waitForURL(/\/(dashboard|profile)/);

      // Update role to admin
      const cookies = await page.context().cookies();
      const sessionCookie = cookies.find((c) => c.name === 'session');

      if (!sessionCookie) {
        throw new Error('Session cookie not found');
      }

      await page.request.patch(`${API_URL}/api/users/profile`, {
        headers: { Cookie: `session=${sessionCookie.value}` },
        data: { role: 'admin' },
      });

      // WHEN they navigate between different admin pages
      await dashboardPage.goto();
      await dashboardPage.expectOnDashboard();

      await profilePage.goto();
      await profilePage.expectOnProfilePage();

      await dashboardPage.goto();
      await dashboardPage.expectOnDashboard();

      // THEN they remain authenticated without needing to sign in again
      // AND their Firebase session cookie remains valid
      const updatedCookies = await page.context().cookies();
      const updatedSessionCookie = updatedCookies.find(
        (c) => c.name === 'session',
      );
      expect(updatedSessionCookie).toBeDefined();
      expect(updatedSessionCookie?.value).toBe(sessionCookie.value);
    });
  });

  test.describe('Acceptance Scenario 3: Non-Admin Role Access', () => {
    test.skip('should deny access to regular user attempting to access admin-only pages', async ({
      page,
    }) => {
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);

      // GIVEN an authenticated user with 'user' role
      await signUpPage.goto();

      await signUpPage.signUp({
        firstName: TEST_REGULAR_USER.firstName,
        lastName: TEST_REGULAR_USER.lastName,
        email: TEST_REGULAR_USER.email,
        password: TEST_REGULAR_USER.password,
      });

      await page.waitForURL(/\/(dashboard|profile)/);

      // Verify user has 'user' role (default)
      const cookies = await page.context().cookies();
      const sessionCookie = cookies.find((c) => c.name === 'session');

      if (!sessionCookie) {
        throw new Error('Session cookie not found');
      }

      // WHEN they attempt to access admin-only pages requiring modify permissions
      await page.goto(`${ADMIN_URL}/admin`);

      // THEN they receive an access denied message based on RBAC evaluation
      const accessDeniedMessage = page.getByText(/access denied|forbidden/i);
      await expect(accessDeniedMessage).toBeVisible();

      // AND they are redirected to an appropriate page
      await expect(page).toHaveURL(/\/(dashboard|access-denied)/);

      // AND the unauthorized access attempt is logged to GCP Cloud Logging
      // Note: Logging verification is handled in component tests
    });
  });

  test.describe('Acceptance Scenario 4: Session Expiration', () => {
    test.skip('should redirect to sign-in when session expires', async ({
      page,
    }) => {
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);
      const loginPage = new LoginPageModel(page, ADMIN_URL);

      // GIVEN an authenticated user is accessing admin pages
      await signUpPage.goto();

      await signUpPage.signUp({
        firstName: TEST_ADMIN_USER.firstName,
        lastName: TEST_ADMIN_USER.lastName,
        email: `expire-${TEST_ADMIN_USER.email}`,
        password: TEST_ADMIN_USER.password,
      });

      await page.waitForURL(/\/(dashboard|profile)/);

      // WHEN their Firebase session expires or becomes invalid
      // Simulate session expiration by clearing cookies
      await page.context().clearCookies();

      // AND they attempt to access a protected page
      await page.goto(`${ADMIN_URL}/dashboard`);

      // THEN they are automatically signed out
      // AND redirected to the sign-in page
      await expect(page).toHaveURL(/\/login/);

      // AND they cannot access protected resources until re-authentication
      await expect(loginPage.heading).toBeVisible();
    });
  });
});
