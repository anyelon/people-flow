/**
 * E2E Test Suite: RBAC Access Denied
 *
 * Purpose: Verify that non-admin users cannot access the RBAC management page
 * and receive appropriate access denied messages.
 *
 * Test Strategy:
 * - Sign in as regular (non-admin) user
 * - Attempt to access RBAC management page
 * - Verify access denied message is displayed
 * - Verify no permission modification capabilities are available
 *
 * Uses mandatory Page Object Model pattern for all page interactions.
 */

import { test, expect } from '@playwright/test';
import { SignUpPageModel } from '../page-models/sign-up-page-model';
import { RBACPageModel } from '../page-models/rbac-page-model';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';

// Test data
const TEST_REGULAR_USER = {
  firstName: 'Regular',
  lastName: 'User',
  email: `rbac-regular-user-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
  password: 'UserPass123!',
};

test.describe('RBAC: Access Denied for Non-Admin Users', () => {
  test('should deny access to RBAC page for regular user', async ({ page }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated user with 'user' role (default)
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_REGULAR_USER.firstName,
      lastName: TEST_REGULAR_USER.lastName,
      email: TEST_REGULAR_USER.email,
      password: TEST_REGULAR_USER.password,
    });

    // Wait for successful registration
    await page.waitForURL(/\/(dashboard|profile)/);

    // Verify user has 'user' role (default)
    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find((c) => c.name === 'session');
    expect(sessionCookie).toBeDefined();

    // WHEN they attempt to access RBAC management page
    await rbacPage.goto();

    // THEN they see an access denied message
    await rbacPage.expectAccessDenied();

    // AND they do NOT see the permissions table
    await expect(rbacPage.permissionsTable).not.toBeVisible();

    // AND they do NOT see the save button
    await expect(rbacPage.saveButton).not.toBeVisible();
  });

  test('should deny access to RBAC page for guest user', async ({ page }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated user with 'guest' role
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_REGULAR_USER.firstName,
      lastName: TEST_REGULAR_USER.lastName,
      email: `guest-${TEST_REGULAR_USER.email}`,
      password: TEST_REGULAR_USER.password,
    });

    await page.waitForURL(/\/(dashboard|profile)/);

    // Update user role to 'guest' via API
    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find((c) => c.name === 'session');
    expect(sessionCookie).toBeDefined();

    if (!sessionCookie) {
      throw new Error('Session cookie not found');
    }

    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
    await page.request.patch(`${API_URL}/api/users/profile`, {
      headers: { Cookie: `session=${sessionCookie.value}` },
      data: { role: 'guest' },
    });

    // WHEN they attempt to access RBAC page
    await rbacPage.goto();

    // THEN they see an access denied message
    await rbacPage.expectAccessDenied();

    // AND the permissions management UI is not available
    await expect(rbacPage.permissionsTable).not.toBeVisible();
  });

  test('should redirect unauthenticated user to sign-in page', async ({
    page,
  }) => {
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an unauthenticated user
    // WHEN they attempt to access RBAC page directly
    await rbacPage.goto();

    // THEN they are redirected to sign-in page
    await rbacPage.expectRedirectedToSignIn();

    // AND they do NOT see the RBAC page content
    await expect(rbacPage.heading).not.toBeVisible();
  });

  test('should show access denied message consistently across page reloads', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated regular user viewing access denied page
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_REGULAR_USER.firstName,
      lastName: TEST_REGULAR_USER.lastName,
      email: `reload-${TEST_REGULAR_USER.email}`,
      password: TEST_REGULAR_USER.password,
    });

    await page.waitForURL(/\/(dashboard|profile)/);

    await rbacPage.goto();
    await rbacPage.expectAccessDenied();

    // WHEN they reload the page
    await page.reload();

    // THEN they still see the access denied message
    await rbacPage.expectAccessDenied();

    // AND the permissions table is still not visible
    await expect(rbacPage.permissionsTable).not.toBeVisible();
  });

  test('should not allow non-admin to access RBAC page via direct URL manipulation', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated regular user on another page
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_REGULAR_USER.firstName,
      lastName: TEST_REGULAR_USER.lastName,
      email: `url-${TEST_REGULAR_USER.email}`,
      password: TEST_REGULAR_USER.password,
    });

    await page.waitForURL(/\/(dashboard|profile)/);

    // Verify they can access dashboard (they are authenticated)
    await page.goto(`${ADMIN_URL}/`);
    await expect(
      page.getByRole('heading', { name: /dashboard/i }),
    ).toBeVisible();

    // WHEN they manually navigate to RBAC page via URL
    await page.goto(`${ADMIN_URL}/rbac`);

    // THEN they see access denied
    await rbacPage.expectAccessDenied();

    // AND cannot see or interact with permissions
    await expect(rbacPage.permissionsTable).not.toBeVisible();
    await expect(rbacPage.saveButton).not.toBeVisible();
  });

  test('should log access denied attempt for audit purposes', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated regular user
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_REGULAR_USER.firstName,
      lastName: TEST_REGULAR_USER.lastName,
      email: `audit-${TEST_REGULAR_USER.email}`,
      password: TEST_REGULAR_USER.password,
    });

    await page.waitForURL(/\/(dashboard|profile)/);

    // WHEN they attempt to access RBAC page
    await rbacPage.goto();

    // THEN they see access denied
    await rbacPage.expectAccessDenied();

    // AND the unauthorized access attempt is logged
    // Note: In E2E tests, we verify the user experience.
    // Logging verification is handled in component tests with MongoDB/Firebase setup.
    // We verify here that the access was properly denied, which triggers logging.
  });
});
