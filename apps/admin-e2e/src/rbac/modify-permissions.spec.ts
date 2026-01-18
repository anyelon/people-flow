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
import { SignUpPageModel } from '../page-models/sign-up-page-model';
import { RBACPageModel } from '../page-models/rbac-page-model';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

// Test data
const TEST_ADMIN_USER = {
  firstName: 'RBAC',
  lastName: 'Modifier',
  email: `rbac-modify-admin-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
  password: 'AdminPass123!',
};

test.describe('RBAC: Modify Permissions', () => {
  test('should allow admin to toggle permission and save changes', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_ADMIN_USER.firstName,
      lastName: TEST_ADMIN_USER.lastName,
      email: TEST_ADMIN_USER.email,
      password: TEST_ADMIN_USER.password,
    });

    await page.waitForURL(/\/(dashboard|profile)/);

    // Update to admin role
    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find((c) => c.name === 'session');
    expect(sessionCookie).toBeDefined();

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

    // AND get initial state of a permission
    const initialState = await rbacPage.isPermissionChecked(
      'User',
      'users',
      'read',
    );

    // AND toggle that permission
    await rbacPage.togglePermission('User', 'users', 'read');

    // THEN the save button becomes enabled
    await rbacPage.expectSaveButtonEnabled();

    // AND they see unsaved changes message
    await rbacPage.expectUnsavedChangesMessage();

    // WHEN they click save
    await rbacPage.clickSave();

    // THEN they see a success message
    await rbacPage.expectSuccessMessage();

    // AND the permission state is updated
    const newState = await rbacPage.isPermissionChecked(
      'User',
      'users',
      'read',
    );
    expect(newState).toBe(!initialState);
  });

  test('should persist permission changes after page reload', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_ADMIN_USER.firstName,
      lastName: TEST_ADMIN_USER.lastName,
      email: `persist-${TEST_ADMIN_USER.email}`,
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

    // WHEN they modify a permission and save
    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    const initialState = await rbacPage.isPermissionChecked(
      'Guest',
      'profiles',
      'write',
    );

    await rbacPage.togglePermission('Guest', 'profiles', 'write');
    await rbacPage.clickSave();
    await rbacPage.expectSuccessMessage();

    const newState = await rbacPage.isPermissionChecked(
      'Guest',
      'profiles',
      'write',
    );
    expect(newState).toBe(!initialState);

    // AND they reload the page
    await page.reload();
    await rbacPage.waitForTableLoad();

    // THEN the permission change is still reflected
    const persistedState = await rbacPage.isPermissionChecked(
      'Guest',
      'profiles',
      'write',
    );
    expect(persistedState).toBe(newState);
    expect(persistedState).toBe(!initialState);
  });

  test('should allow modifying multiple permissions before saving', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_ADMIN_USER.firstName,
      lastName: TEST_ADMIN_USER.lastName,
      email: `multiple-${TEST_ADMIN_USER.email}`,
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

    // WHEN they modify multiple permissions
    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    // Get initial states
    const initial1 = await rbacPage.isPermissionChecked(
      'User',
      'users',
      'list',
    );
    const initial2 = await rbacPage.isPermissionChecked(
      'User',
      'profiles',
      'delete',
    );
    const initial3 = await rbacPage.isPermissionChecked(
      'Guest',
      'users',
      'read',
    );

    // Toggle multiple permissions
    await rbacPage.togglePermission('User', 'users', 'list');
    await rbacPage.togglePermission('User', 'profiles', 'delete');
    await rbacPage.togglePermission('Guest', 'users', 'read');

    // AND save all changes at once
    await rbacPage.clickSave();
    await rbacPage.expectSuccessMessage();

    // THEN all permission changes are persisted
    const new1 = await rbacPage.isPermissionChecked('User', 'users', 'list');
    const new2 = await rbacPage.isPermissionChecked(
      'User',
      'profiles',
      'delete',
    );
    const new3 = await rbacPage.isPermissionChecked('Guest', 'users', 'read');

    expect(new1).toBe(!initial1);
    expect(new2).toBe(!initial2);
    expect(new3).toBe(!initial3);
  });

  test('should disable save button when no changes are made', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user viewing RBAC page
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_ADMIN_USER.firstName,
      lastName: TEST_ADMIN_USER.lastName,
      email: `no-changes-${TEST_ADMIN_USER.email}`,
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

    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    // WHEN no changes are made
    // THEN the save button is disabled
    await rbacPage.expectSaveButtonDisabled();

    // WHEN they toggle and then toggle back (no net change)
    await rbacPage.togglePermission('User', 'users', 'read');
    await rbacPage.expectSaveButtonEnabled();

    await rbacPage.togglePermission('User', 'users', 'read');

    // THEN the save button is disabled again
    await rbacPage.expectSaveButtonDisabled();
  });

  test('should show error message if save fails', async ({ page }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user
    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: TEST_ADMIN_USER.firstName,
      lastName: TEST_ADMIN_USER.lastName,
      email: `error-${TEST_ADMIN_USER.email}`,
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

    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    // WHEN they try to remove admin's RBAC permissions (should fail due to protection)
    // First, verify this is the only admin user
    const isAdminRBACWrite = await rbacPage.isPermissionChecked(
      'Administrator',
      'rbac',
      'write',
    );

    if (isAdminRBACWrite) {
      // Try to remove it
      await rbacPage.togglePermission('Administrator', 'rbac', 'write');
      await rbacPage.clickSave();

      // THEN they see an error message
      await rbacPage.expectErrorMessage();
    }
  });
});
