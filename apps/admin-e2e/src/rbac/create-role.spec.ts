/**
 * E2E Test Suite: Create New RBAC Role via UI (T194)
 *
 * Purpose: Verify that admin users can create new roles through the Create Role form
 * with proper validation and error handling.
 *
 * Test Strategy:
 * - Sign in as admin user
 * - Navigate to RBAC page
 * - Click "Create New Role" button
 * - Fill out create role form
 * - Submit and verify role creation
 * - Test form validation
 * - Test error scenarios
 *
 * Uses mandatory Page Object Model pattern for all page interactions.
 */

import { test, expect } from '@playwright/test';
import { SignUpPageModel } from '../page-models/sign-up-page-model';
import { RBACPageModel } from '../page-models/rbac-page-model';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3002';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

test.describe('RBAC: Create New Role via UI', () => {
  test('should successfully create a new role with valid data', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user
    const adminUser = {
      firstName: 'Admin',
      lastName: 'User',
      email: `admin-create-role-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      password: 'AdminPass123!',
    };

    await signUpPage.goto();
    await signUpPage.signUp(adminUser);
    // Wait for sign-up redirect to either profile (sign-up) or root/dashboard
    await page.waitForURL(/\/(profile|$)/);

    // Set admin role
    await page.evaluate(
      async ({ apiUrl, email }) => {
        const response = await fetch(`${apiUrl}/api/test/set-role`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role: 'admin' }),
          credentials: 'include',
        });
        if (!response.ok) {
          throw new Error('Failed to set admin role');
        }
      },
      { apiUrl: API_URL, email: adminUser.email },
    );

    await page.reload();
    await page.waitForLoadState('networkidle');

    // Navigate to RBAC page
    await rbacPage.goto();
    await rbacPage.expectToBeVisible();

    // WHEN clicking "Create New Role" button
    const createButton = page.getByRole('button', {
      name: /create new role/i,
    });
    await expect(createButton).toBeVisible();
    await createButton.click();

    // THEN Create Role modal should appear
    await expect(
      page.getByRole('heading', { name: /create new role/i }),
    ).toBeVisible();

    // Fill out the form with valid data
    const uniqueRoleName = `content_editor_${Date.now()}`;
    await page.getByLabel(/role name/i).fill(uniqueRoleName);
    await page.getByLabel(/display name/i).fill('Content Editor');
    await page.getByLabel(/description/i).fill('Can edit and manage content');

    // Add permissions - check operations for "posts" entity
    await page.locator('input[placeholder*="posts"]').first().fill('posts');
    await page
      .locator('input[type="checkbox"]')
      .filter({ hasText: 'read' })
      .first()
      .check();
    await page
      .locator('input[type="checkbox"]')
      .filter({ hasText: 'write' })
      .first()
      .check();

    // Submit the form
    await page.getByRole('button', { name: /^create role$/i }).click();

    // THEN modal should close and role should appear in table
    await expect(
      page.getByRole('heading', { name: /create new role/i }),
    ).not.toBeVisible();

    // Verify new role appears in the table
    await rbacPage.waitForTableLoad();
    const roleNames = await rbacPage.getRoleNames();
    expect(roleNames).toContain('Content Editor');
  });

  test('should validate role name format (alphanumeric + underscores only)', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // Setup admin user
    const adminUser = {
      firstName: 'Admin',
      lastName: 'User',
      email: `admin-validate-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      password: 'AdminPass123!',
    };

    await signUpPage.goto();
    await signUpPage.signUp(adminUser);
    // Wait for sign-up redirect to profile
    await page.waitForURL(/\/profile/);

    await page.evaluate(
      async ({ apiUrl, email }) => {
        await fetch(`${apiUrl}/api/test/set-role`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role: 'admin' }),
          credentials: 'include',
        });
      },
      { apiUrl: API_URL, email: adminUser.email },
    );

    await page.reload();
    await rbacPage.goto();

    // Open create form
    await page.getByRole('button', { name: /create new role/i }).click();

    // WHEN entering invalid role name (with special characters)
    await page.getByLabel(/role name/i).fill('content-editor!');
    await page.getByLabel(/display name/i).fill('Content Editor');

    // Add at least one permission
    await page.locator('input[placeholder*="posts"]').first().fill('posts');
    await page
      .locator('input[type="checkbox"]')
      .filter({ hasText: 'read' })
      .first()
      .check();

    // Try to submit
    await page.getByRole('button', { name: /^create role$/i }).click();

    // THEN validation error should be shown
    await expect(
      page.getByText(/lowercase alphanumeric with underscores/i),
    ).toBeVisible();
  });

  test('should require at least one permission', async ({ page }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // Setup admin user
    const adminUser = {
      firstName: 'Admin',
      lastName: 'User',
      email: `admin-noperm-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      password: 'AdminPass123!',
    };

    await signUpPage.goto();
    await signUpPage.signUp(adminUser);
    // Wait for sign-up redirect to profile
    await page.waitForURL(/\/profile/);

    await page.evaluate(
      async ({ apiUrl, email }) => {
        await fetch(`${apiUrl}/api/test/set-role`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role: 'admin' }),
          credentials: 'include',
        });
      },
      { apiUrl: API_URL, email: adminUser.email },
    );

    await page.reload();
    await rbacPage.goto();

    // Open create form
    await page.getByRole('button', { name: /create new role/i }).click();

    // WHEN filling form without any permissions
    await page.getByLabel(/role name/i).fill('viewer');
    await page.getByLabel(/display name/i).fill('Viewer');

    // Try to submit without filling entity or checking operations
    await page.getByRole('button', { name: /^create role$/i }).click();

    // THEN validation error should be shown
    await expect(
      page
        .getByText(/at least one permission/i)
        .or(page.getByText(/entity and at least one operation/i)),
    ).toBeVisible();
  });

  test('should prevent duplicate role names', async ({ page }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // Setup admin user
    const adminUser = {
      firstName: 'Admin',
      lastName: 'User',
      email: `admin-duplicate-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      password: 'AdminPass123!',
    };

    await signUpPage.goto();
    await signUpPage.signUp(adminUser);
    // Wait for sign-up redirect to profile
    await page.waitForURL(/\/profile/);

    await page.evaluate(
      async ({ apiUrl, email }) => {
        await fetch(`${apiUrl}/api/test/set-role`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role: 'admin' }),
          credentials: 'include',
        });
      },
      { apiUrl: API_URL, email: adminUser.email },
    );

    await page.reload();
    await rbacPage.goto();

    // Open create form
    await page.getByRole('button', { name: /create new role/i }).click();

    // WHEN attempting to create a role with existing name
    await page.getByLabel(/role name/i).fill('admin');
    await page.getByLabel(/display name/i).fill('Another Admin');
    await page.locator('input[placeholder*="posts"]').first().fill('users');
    await page
      .locator('input[type="checkbox"]')
      .filter({ hasText: 'read' })
      .first()
      .check();

    await page.getByRole('button', { name: /^create role$/i }).click();

    // THEN error message should be shown
    await expect(page.getByText(/already exists/i)).toBeVisible();
  });

  test('should allow adding multiple permissions', async ({ page }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // Setup admin user
    const adminUser = {
      firstName: 'Admin',
      lastName: 'User',
      email: `admin-multi-perm-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      password: 'AdminPass123!',
    };

    await signUpPage.goto();
    await signUpPage.signUp(adminUser);
    // Wait for sign-up redirect to profile
    await page.waitForURL(/\/profile/);

    await page.evaluate(
      async ({ apiUrl, email }) => {
        await fetch(`${apiUrl}/api/test/set-role`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role: 'admin' }),
          credentials: 'include',
        });
      },
      { apiUrl: API_URL, email: adminUser.email },
    );

    await page.reload();
    await rbacPage.goto();

    // Open create form
    await page.getByRole('button', { name: /create new role/i }).click();

    // Fill basic info
    const uniqueRoleName = `moderator_${Date.now()}`;
    await page.getByLabel(/role name/i).fill(uniqueRoleName);
    await page.getByLabel(/display name/i).fill('Moderator');

    // Add first permission for "posts"
    const firstEntityInput = page
      .locator('input[placeholder*="posts"]')
      .first();
    await firstEntityInput.fill('posts');

    // Get all checkboxes in first permission card
    const firstPermCard = page.locator('[class*="p-4"]').first();
    await firstPermCard
      .locator('input[type="checkbox"]')
      .filter({ hasText: 'read' })
      .check();
    await firstPermCard
      .locator('input[type="checkbox"]')
      .filter({ hasText: 'delete' })
      .check();

    // WHEN clicking "Add Permission" button
    const addPermButton = page.getByRole('button', { name: /add permission/i });
    await addPermButton.click();

    // THEN second permission form should appear
    const entityInputs = page.locator('input[placeholder*="posts"]');
    await expect(entityInputs).toHaveCount(2);

    // Add second permission for "comments"
    const secondEntityInput = entityInputs.nth(1);
    await secondEntityInput.fill('comments');

    // Get second permission card
    const secondPermCard = page.locator('[class*="p-4"]').nth(1);
    await secondPermCard
      .locator('input[type="checkbox"]')
      .filter({ hasText: 'read' })
      .check();

    // Submit the form
    await page.getByRole('button', { name: /^create role$/i }).click();

    // THEN modal should close and role should be created
    await expect(
      page.getByRole('heading', { name: /create new role/i }),
    ).not.toBeVisible();
  });

  test('should allow canceling form without creating role', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);
    const rbacPage = new RBACPageModel(page, ADMIN_URL);

    // Setup admin user
    const adminUser = {
      firstName: 'Admin',
      lastName: 'User',
      email: `admin-cancel-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      password: 'AdminPass123!',
    };

    await signUpPage.goto();
    await signUpPage.signUp(adminUser);
    // Wait for sign-up redirect to profile
    await page.waitForURL(/\/profile/);

    await page.evaluate(
      async ({ apiUrl, email }) => {
        await fetch(`${apiUrl}/api/test/set-role`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role: 'admin' }),
          credentials: 'include',
        });
      },
      { apiUrl: API_URL, email: adminUser.email },
    );

    await page.reload();
    await rbacPage.goto();
    await rbacPage.waitForTableLoad();

    // Get initial role count
    const initialRoleNames = await rbacPage.getRoleNames();

    // Open create form
    await page.getByRole('button', { name: /create new role/i }).click();

    // Fill some data
    await page.getByLabel(/role name/i).fill('test_role');
    await page.getByLabel(/display name/i).fill('Test Role');

    // WHEN clicking Cancel button
    const cancelButton = page.getByRole('button', { name: /cancel/i });
    await cancelButton.click();

    // THEN modal should close and no role should be created
    await expect(
      page.getByRole('heading', { name: /create new role/i }),
    ).not.toBeVisible();

    // Verify role count unchanged
    await rbacPage.waitForTableLoad();
    const finalRoleNames = await rbacPage.getRoleNames();
    expect(finalRoleNames).toEqual(initialRoleNames);
  });
});
