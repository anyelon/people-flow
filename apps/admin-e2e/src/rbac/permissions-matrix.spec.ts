/**
 * E2E Test Suite: RBAC Permissions Matrix (US7)
 *
 * Tests viewing and modifying the RBAC permissions matrix including:
 * - Viewing all roles and their permissions
 * - Toggling individual permissions
 * - Saving changes and persistence
 * - Error handling for save failures
 *
 * Uses auth fixtures and seeded TEST_USERS for reliable testing.
 */

import { test, expect } from '../fixtures/auth-fixtures';
import { RBACPageModel } from '../page-models/rbac-page-model';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';

test.describe('RBAC Permissions Matrix', () => {
  test.describe('View Permissions Matrix', () => {
    test('should display RBAC permissions matrix for admin user', async ({
      adminPage,
    }) => {
      const rbacPage = new RBACPageModel(adminPage, ADMIN_URL);

      // Navigate to RBAC page (admin already logged in via fixture)
      await rbacPage.goto();

      // RBAC page should load successfully
      await rbacPage.expectToBeVisible();

      // Permissions matrix table should be visible
      await rbacPage.expectPermissionsTableVisible();

      // Table should be fully loaded
      await rbacPage.waitForTableLoad();

      // All system roles should be displayed
      await rbacPage.expectRoleVisible('Administrator');
      await rbacPage.expectRoleVisible('User');
      await rbacPage.expectRoleVisible('Guest');
    });

    test('should display all entities and operations in the matrix', async ({
      adminPage,
    }) => {
      const rbacPage = new RBACPageModel(adminPage, ADMIN_URL);

      // Navigate to RBAC page
      await rbacPage.goto();
      await rbacPage.waitForTableLoad();

      // Column headers for all entities and operations should be visible
      const entities = ['users', 'profiles', 'rbac'];
      const operations = ['read', 'write', 'list', 'delete'];

      for (const entity of entities) {
        await expect(
          adminPage.locator(`th:has-text("${entity}")`).first(),
        ).toBeVisible();

        for (const operation of operations) {
          await expect(
            adminPage.locator(`th:has-text("${operation}")`).first(),
          ).toBeVisible();
        }
      }
    });

    test('should display permission checkboxes for all roles', async ({
      adminPage,
    }) => {
      const rbacPage = new RBACPageModel(adminPage, ADMIN_URL);

      // Navigate to RBAC page
      await rbacPage.goto();
      await rbacPage.waitForTableLoad();

      // Admin role checkboxes
      const adminUsersReadCheckbox = adminPage.locator(
        'input[aria-label="admin - users read"]',
      );
      const adminRBACWriteCheckbox = adminPage.locator(
        'input[aria-label="admin - rbac write"]',
      );

      // User role checkboxes
      const userProfilesReadCheckbox = adminPage.locator(
        'input[aria-label="user - profiles read"]',
      );

      // Guest role checkboxes
      const guestProfilesReadCheckbox = adminPage.locator(
        'input[aria-label="guest - profiles read"]',
      );

      // All checkboxes should be visible and interactive
      await expect(adminUsersReadCheckbox).toBeVisible();
      await expect(adminRBACWriteCheckbox).toBeVisible();
      await expect(userProfilesReadCheckbox).toBeVisible();
      await expect(guestProfilesReadCheckbox).toBeVisible();
    });

    test('should display role descriptions in the table', async ({
      adminPage,
    }) => {
      const rbacPage = new RBACPageModel(adminPage, ADMIN_URL);

      // Navigate to RBAC page
      await rbacPage.goto();
      await rbacPage.waitForTableLoad();

      // Each role should display its description
      await expect(
        adminPage.getByText(/full system access/i, { exact: false }),
      ).toBeVisible();
      await expect(
        adminPage.getByText(/can view all data/i, { exact: false }),
      ).toBeVisible();
      await expect(
        adminPage.getByText(/view-only access/i, { exact: false }),
      ).toBeVisible();
    });
  });

  test.describe('Modify Permissions', () => {
    test('should allow admin to toggle permission and save changes', async ({
      adminPage,
    }) => {
      const rbacPage = new RBACPageModel(adminPage, ADMIN_URL);

      // Navigate to RBAC page
      await rbacPage.goto();
      await rbacPage.waitForTableLoad();

      // Get initial state of a permission
      const initialState = await rbacPage.isPermissionChecked(
        'admin',
        'users',
        'read',
      );

      // Toggle permission
      await rbacPage.togglePermission('admin', 'users', 'read');

      // Save button should become enabled
      await rbacPage.expectSaveButtonEnabled();

      // Save the change
      await rbacPage.clickSave();
      await rbacPage.expectSuccessMessage();

      // New state should be persisted
      const newState = await rbacPage.isPermissionChecked(
        'admin',
        'users',
        'read',
      );
      expect(newState).toBe(!initialState);
    });

    test('should persist permission changes after page reload', async ({
      adminPage,
    }) => {
      const rbacPage = new RBACPageModel(adminPage, ADMIN_URL);

      // Navigate to RBAC page
      await rbacPage.goto();
      await rbacPage.waitForTableLoad();

      // Get initial state and toggle
      const initialState = await rbacPage.isPermissionChecked(
        'guest',
        'profiles',
        'write',
      );

      await rbacPage.togglePermission('guest', 'profiles', 'write');
      await rbacPage.clickSave();
      await rbacPage.expectSuccessMessage();

      const newState = await rbacPage.isPermissionChecked(
        'guest',
        'profiles',
        'write',
      );
      expect(newState).toBe(!initialState);

      // Reload page
      await adminPage.reload();
      await rbacPage.waitForTableLoad();

      // Permission change should still be reflected
      const persistedState = await rbacPage.isPermissionChecked(
        'guest',
        'profiles',
        'write',
      );
      expect(persistedState).toBe(newState);
    });

    test('should allow modifying multiple permissions before saving', async ({
      adminPage,
    }) => {
      const rbacPage = new RBACPageModel(adminPage, ADMIN_URL);

      // Navigate to RBAC page
      await rbacPage.goto();
      await rbacPage.waitForTableLoad();

      // Get initial states
      const initial1 = await rbacPage.isPermissionChecked(
        'user',
        'users',
        'list',
      );
      const initial2 = await rbacPage.isPermissionChecked(
        'user',
        'profiles',
        'write',
      );
      const initial3 = await rbacPage.isPermissionChecked(
        'guest',
        'users',
        'read',
      );

      // Toggle multiple permissions
      await rbacPage.togglePermission('user', 'users', 'list');
      await rbacPage.togglePermission('user', 'profiles', 'write');
      await rbacPage.togglePermission('guest', 'users', 'read');

      // Save all changes at once
      await rbacPage.clickSave();
      await rbacPage.expectSuccessMessage();

      // All permission changes should be persisted
      const new1 = await rbacPage.isPermissionChecked('user', 'users', 'list');
      const new2 = await rbacPage.isPermissionChecked(
        'user',
        'profiles',
        'write',
      );
      const new3 = await rbacPage.isPermissionChecked('guest', 'users', 'read');

      expect(new1).toBe(!initial1);
      expect(new2).toBe(!initial2);
      expect(new3).toBe(!initial3);
    });

    test('should disable save button when no changes are made', async ({
      adminPage,
    }) => {
      const rbacPage = new RBACPageModel(adminPage, ADMIN_URL);

      // Navigate to RBAC page
      await rbacPage.goto();
      await rbacPage.waitForTableLoad();

      // Save button should be disabled initially
      await rbacPage.expectSaveButtonDisabled();

      // Toggle a permission
      await rbacPage.togglePermission('user', 'rbac', 'read');
      await rbacPage.expectSaveButtonEnabled();

      // Revert the change
      await rbacPage.togglePermission('user', 'rbac', 'read');

      // Save button should be disabled again
      await rbacPage.expectSaveButtonDisabled();
    });

    test('should show error message if save fails', async ({ adminPage }) => {
      const rbacPage = new RBACPageModel(adminPage, ADMIN_URL);

      // Navigate to RBAC page
      await rbacPage.goto();
      await rbacPage.waitForTableLoad();

      // Toggle a permission
      await rbacPage.togglePermission('user', 'profiles', 'read');

      // Simulate network error
      await adminPage.context().setOffline(true);

      // Try to save
      await rbacPage.clickSave();

      // Error message should be shown
      await rbacPage.expectErrorMessage();

      // Restore network connection
      await adminPage.context().setOffline(false);
    });
  });
});
