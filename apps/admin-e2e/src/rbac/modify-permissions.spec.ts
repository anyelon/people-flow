/**
 * E2E Test Suite: Modify RBAC Permissions
 *
 * Purpose: Verify that admin users can modify role permissions and the changes
 * are persisted correctly in the database.
 *
 * Test Strategy:
 * - Sign in as admin user
 * - Navigate to RBAC management page
 * - Toggle permission checkbox for a role
 * - Save changes
 * - Verify success message
 * - Reload page and verify changes persisted
 *
 * Uses mandatory Page Object Model pattern for all page interactions.
 */

import { test, expect } from '@playwright/test';
import { LoginPageModel } from '../page-models/login-page-model';
import { RBACPageModel } from '../page-models/rbac-page-model';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3002';

// Use pre-seeded admin user from global setup
const TEST_ADMIN_USER = {
  email: 'admin@example.com',
  password: 'Admin@1234',
};

test.describe('RBAC: Modify Permissions', () => {
  test('should allow admin to toggle permission and save changes', async ({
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

    // AND get initial state of a permission
    const initialState = await rbacPage.isPermissionChecked(
      'admin',
      'users',
      'read',
    );

    // AND toggle that permission
    await rbacPage.togglePermission('admin', 'users', 'read');

    // THEN the save button becomes enabled
    await rbacPage.expectSaveButtonEnabled();

    // AND save the change
    await rbacPage.clickSave();
    await rbacPage.expectSuccessMessage();

    // AND the new state is persisted
    const newState = await rbacPage.isPermissionChecked(
      'admin',
      'users',
      'read',
    );
    expect(newState).toBe(!initialState);
  });

  test('should persist permission changes after page reload', async ({
    page,
  }) => {
    const loginPage = new LoginPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user (pre-seeded in global setup)
    await loginPage.goto();
    await loginPage.login(TEST_ADMIN_USER);

    // WHEN they modify a permission and save
    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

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

    // AND they reload the page
    await page.reload();
    await rbacPage.waitForTableLoad();

    // THEN the permission change is still reflected
    const persistedState = await rbacPage.isPermissionChecked(
      'guest',
      'profiles',
      'write',
    );
    expect(persistedState).toBe(newState);
    expect(persistedState).toBe(!initialState);
  });

  test('should allow modifying multiple permissions before saving', async ({
    page,
  }) => {
    const loginPage = new LoginPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user (pre-seeded in global setup)
    await loginPage.goto();
    await loginPage.login(TEST_ADMIN_USER);

    // WHEN they modify multiple permissions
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

    // AND save all changes at once
    await rbacPage.clickSave();
    await rbacPage.expectSuccessMessage();

    // THEN all permission changes are persisted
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
    page,
  }) => {
    const loginPage = new LoginPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user viewing RBAC page
    await loginPage.goto();
    await loginPage.login(TEST_ADMIN_USER);

    // WHEN they navigate to RBAC page without making changes
    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    // THEN the save button is disabled
    await rbacPage.expectSaveButtonDisabled();

    // AND modify then revert a permission
    await rbacPage.togglePermission('user', 'rbac', 'read');
    // Save button should now be enabled
    await rbacPage.expectSaveButtonEnabled();

    // Revert the change
    await rbacPage.togglePermission('user', 'rbac', 'read');
    // Save button should be disabled again since we're back to initial state
    await rbacPage.expectSaveButtonDisabled();
  });

  test('should show error message if save fails', async ({ page }) => {
    const loginPage = new LoginPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user
    await loginPage.goto();
    await loginPage.login(TEST_ADMIN_USER);

    // WHEN they navigate to RBAC page
    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    // AND toggle a permission
    await rbacPage.togglePermission('user', 'profiles', 'read');

    // AND they manually abort the request (simulate network error)
    await page.context().setOffline(true);

    // AND try to save
    await rbacPage.clickSave();

    // THEN an error message should be shown
    await rbacPage.expectErrorMessage();

    // Restore network connection
    await page.context().setOffline(false);
  });
});
