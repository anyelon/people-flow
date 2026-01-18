/**
 * E2E Test Suite: View RBAC Permissions Matrix
 *
 * Purpose: Verify that admin users can view the RBAC permissions management page
 * and see all roles with their current permissions displayed correctly.
 *
 * Test Strategy:
 * - Sign in as admin user
 * - Navigate to RBAC management page
 * - Verify permissions matrix displays
 * - Verify all roles (admin, user, guest) are shown
 * - Verify all entities (users, profiles, rbac) and operations (read, write, list, delete) are displayed
 *
 * Uses mandatory Page Object Model pattern for all page interactions.
 */

import { test, expect } from '@playwright/test';
import { SignUpPageModel } from '../page-models/sign-up-page-model';
import { RBACPageModel } from '../page-models/rbac-page-model';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

// Test data
const TEST_ADMIN_USER = {
  firstName: 'RBAC',
  lastName: 'Admin',
  email: `rbac-view-admin-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
  password: 'AdminPass123!',
};

test.describe('RBAC: View Permissions Matrix', () => {
  test('should display RBAC permissions matrix for admin user', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated user with 'admin' role
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_ADMIN_USER.firstName,
      lastName: TEST_ADMIN_USER.lastName,
      email: TEST_ADMIN_USER.email,
      password: TEST_ADMIN_USER.password,
    });

    // Wait for successful registration
    await page.waitForURL(/\/(dashboard|profile)/);

    // Update user role to 'admin' via API
    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find((c) => c.name === 'session');
    expect(sessionCookie).toBeDefined();

    if (!sessionCookie) {
      throw new Error('Session cookie not found after registration');
    }

    const updateRoleResponse = await page.request.patch(
      `${API_URL}/api/users/profile`,
      {
        headers: { Cookie: `session=${sessionCookie.value}` },
        data: { role: 'admin' },
      },
    );

    expect(updateRoleResponse.ok()).toBeTruthy();

    // WHEN they navigate to RBAC management page
    await rbacPage.goto();

    // THEN the RBAC page loads successfully
    await rbacPage.expectToBeVisible();

    // AND they see the permissions matrix table
    await rbacPage.expectPermissionsTableVisible();

    // AND the table is fully loaded
    await rbacPage.waitForTableLoad();

    // AND all system roles are displayed
    await rbacPage.expectRoleVisible('Administrator');
    await rbacPage.expectRoleVisible('User');
    await rbacPage.expectRoleVisible('Guest');
  });

  test('should display all entities and operations in the matrix', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_ADMIN_USER.firstName,
      lastName: TEST_ADMIN_USER.lastName,
      email: `entities-${TEST_ADMIN_USER.email}`,
      password: TEST_ADMIN_USER.password,
    });

    await page.waitForURL(/\/(dashboard|profile)/);

    // Update to admin role
    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find((c) => c.name === 'session');

    if (!sessionCookie) {
      throw new Error('Session cookie not found');
    }

    await page.request.patch(`${API_URL}/api/users/profile`, {
      headers: { Cookie: `session=${sessionCookie.value}` },
      data: { role: 'admin' },
    });

    // WHEN they navigate to RBAC page
    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    // THEN they see column headers for all entities and operations
    const entities = ['users', 'profiles', 'rbac'];
    const operations = ['read', 'write', 'list', 'delete'];

    for (const entity of entities) {
      // Check entity headers are visible
      await expect(page.getByText(entity, { exact: false })).toBeVisible();

      for (const operation of operations) {
        // Check operation headers are visible
        await expect(page.getByText(operation, { exact: false })).toBeVisible();
      }
    }
  });

  test('should display correct default permissions for each role', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_ADMIN_USER.firstName,
      lastName: TEST_ADMIN_USER.lastName,
      email: `defaults-${TEST_ADMIN_USER.email}`,
      password: TEST_ADMIN_USER.password,
    });

    await page.waitForURL(/\/(dashboard|profile)/);

    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find((c) => c.name === 'session');

    if (!sessionCookie) {
      throw new Error('Session cookie not found');
    }

    await page.request.patch(`${API_URL}/api/users/profile`, {
      headers: { Cookie: `session=${sessionCookie.value}` },
      data: { role: 'admin' },
    });

    // WHEN they view the RBAC matrix
    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    // THEN admin role has all permissions checked
    const adminHasUsersRead = await rbacPage.isPermissionChecked(
      'Administrator',
      'users',
      'read',
    );
    const adminHasUsersWrite = await rbacPage.isPermissionChecked(
      'Administrator',
      'users',
      'write',
    );
    const adminHasRBACWrite = await rbacPage.isPermissionChecked(
      'Administrator',
      'rbac',
      'write',
    );

    expect(adminHasUsersRead).toBe(true);
    expect(adminHasUsersWrite).toBe(true);
    expect(adminHasRBACWrite).toBe(true);

    // AND user role has limited permissions (read only for profiles)
    const userHasProfilesRead = await rbacPage.isPermissionChecked(
      'User',
      'profiles',
      'read',
    );
    const userHasProfilesWrite = await rbacPage.isPermissionChecked(
      'User',
      'profiles',
      'write',
    );

    expect(userHasProfilesRead).toBe(true);
    expect(userHasProfilesWrite).toBe(true);

    // AND guest role has minimal permissions
    const guestHasProfilesRead = await rbacPage.isPermissionChecked(
      'Guest',
      'profiles',
      'read',
    );
    const guestHasUsersWrite = await rbacPage.isPermissionChecked(
      'Guest',
      'users',
      'write',
    );

    expect(guestHasProfilesRead).toBe(true);
    expect(guestHasUsersWrite).toBe(false);
  });

  test('should display role descriptions in the table', async ({ page }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_ADMIN_USER.firstName,
      lastName: TEST_ADMIN_USER.lastName,
      email: `descriptions-${TEST_ADMIN_USER.email}`,
      password: TEST_ADMIN_USER.password,
    });

    await page.waitForURL(/\/(dashboard|profile)/);

    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find((c) => c.name === 'session');

    if (!sessionCookie) {
      throw new Error('Session cookie not found');
    }

    await page.request.patch(`${API_URL}/api/users/profile`, {
      headers: { Cookie: `session=${sessionCookie.value}` },
      data: { role: 'admin' },
    });

    // WHEN they view the RBAC matrix
    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    // THEN each role displays its description
    await expect(
      page.getByText(/full system access/i, { exact: false }),
    ).toBeVisible();
    await expect(
      page.getByText(/standard user access/i, { exact: false }),
    ).toBeVisible();
    await expect(
      page.getByText(/read-only access/i, { exact: false }),
    ).toBeVisible();
  });
});
