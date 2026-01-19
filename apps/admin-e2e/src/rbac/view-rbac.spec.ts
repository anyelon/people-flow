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
import { LoginPageModel } from '../page-models/login-page-model';
import { RBACPageModel } from '../page-models/rbac-page-model';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';

// Use pre-seeded admin user from global setup
const TEST_ADMIN_USER = {
  email: 'admin@example.com',
  password: 'Admin@1234',
};

test.describe('RBAC: View Permissions Matrix', () => {
  test('should display RBAC permissions matrix for admin user', async ({
    page,
  }) => {
    const loginPage = new LoginPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user (pre-seeded in global setup)
    await loginPage.goto();
    await loginPage.login(TEST_ADMIN_USER);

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
    const loginPage = new LoginPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user (pre-seeded in global setup)
    await loginPage.goto();
    await loginPage.login(TEST_ADMIN_USER);

    // WHEN they navigate to RBAC page
    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    // THEN they see column headers for all entities and operations
    const entities = ['users', 'profiles', 'rbac'];
    const operations = ['read', 'write', 'list', 'delete'];

    for (const entity of entities) {
      // Check entity headers are visible in table header
      await expect(
        page.locator(`th:has-text("${entity}")`).first(),
      ).toBeVisible();

      for (const operation of operations) {
        // Check operation headers are visible
        await expect(
          page.locator(`th:has-text("${operation}")`).first(),
        ).toBeVisible();
      }
    }
  });

  test('should display correct default permissions for each role', async ({
    page,
  }) => {
    const loginPage = new LoginPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user (pre-seeded in global setup)
    await loginPage.goto();
    await loginPage.login(TEST_ADMIN_USER);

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
    const loginPage = new LoginPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user (pre-seeded in global setup)
    await loginPage.goto();
    await loginPage.login(TEST_ADMIN_USER);

    // WHEN they view the RBAC matrix
    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    // THEN each role displays its description
    await expect(
      page.getByText(/full system access/i, { exact: false }),
    ).toBeVisible();
    await expect(
      page.getByText(/can view all data/i, { exact: false }),
    ).toBeVisible();
    await expect(
      page.getByText(/view-only access/i, { exact: false }),
    ).toBeVisible();
  });
});
