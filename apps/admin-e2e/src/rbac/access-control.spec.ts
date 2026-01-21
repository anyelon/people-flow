/**
 * E2E Test Suite: RBAC Access Control (US4/US5)
 *
 * Tests access control for RBAC features including:
 * - Navigation menu visibility based on role
 * - Access denied for non-admin users
 * - Redirect behavior for unauthenticated users
 *
 * Uses auth fixtures and seeded TEST_USERS for reliable testing.
 */

import { test, expect } from '../fixtures/auth-fixtures';
import { RBACPageModel } from '../page-models/rbac-page-model';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';

test.describe('RBAC Access Control', () => {
  test.describe('Navigation Menu Visibility', () => {
    test('should show RBAC Management menu item for admin users', async ({
      adminPage,
    }) => {
      // Admin user is already logged in via fixture
      // RBAC Management menu item should be visible
      const rbacMenuItem = adminPage.locator('nav a[href="/rbac"]');
      await expect(rbacMenuItem).toBeVisible();

      // Verify menu item text
      await expect(rbacMenuItem).toContainText('RBAC Management');

      // Verify clicking navigates to RBAC page
      await rbacMenuItem.click();
      await expect(adminPage).toHaveURL(/\/rbac/);
      await expect(
        adminPage.getByRole('heading', { name: 'RBAC Management' }),
      ).toBeVisible();
    });

    test('should hide RBAC Management menu item for regular users', async ({
      loggedInPage,
    }) => {
      // Regular user is already logged in via fixture
      // RBAC Management menu item should NOT be visible
      const rbacMenuItem = loggedInPage.locator('nav a[href="/rbac"]');
      await expect(rbacMenuItem).not.toBeVisible();
    });

    test('should position RBAC Management menu item correctly for admin', async ({
      adminPage,
    }) => {
      // Admin user is already logged in via fixture
      const navLinks = adminPage.locator('nav a');

      // Both RBAC and People items should exist
      const rbacMenuItem = adminPage.locator('nav a[href="/rbac"]');
      const peopleMenuItem = adminPage.locator('nav a[href="/people"]');
      await expect(rbacMenuItem).toBeVisible();
      await expect(peopleMenuItem).toBeVisible();

      // Get all nav items text
      const allLinks = await navLinks.allTextContents();

      // Verify RBAC Management comes after People in the list
      const rbacPosition = allLinks.findIndex((text) =>
        text.includes('RBAC Management'),
      );
      const peoplePosition = allLinks.findIndex((text) =>
        text.includes('People'),
      );

      expect(rbacPosition).toBeGreaterThan(peoplePosition);
    });
  });

  test.describe('Access Denied for Non-Admin Users', () => {
    test('should deny access to RBAC page for regular user', async ({
      loggedInPage,
    }) => {
      const rbacPage = new RBACPageModel(loggedInPage, ADMIN_URL);

      // Regular user attempts to access RBAC page
      await rbacPage.goto();

      // Should see access denied message
      await rbacPage.expectAccessDenied();

      // Permissions table should NOT be visible
      await expect(rbacPage.permissionsTable).not.toBeVisible();

      // Save button should NOT be visible
      await expect(rbacPage.saveButton).not.toBeVisible();
    });

    test('should show access denied consistently across page reloads', async ({
      loggedInPage,
    }) => {
      const rbacPage = new RBACPageModel(loggedInPage, ADMIN_URL);

      // Regular user navigates to RBAC page
      await rbacPage.goto();
      await rbacPage.expectAccessDenied();

      // Reload page
      await loggedInPage.reload();

      // Should still see access denied
      await rbacPage.expectAccessDenied();
      await expect(rbacPage.permissionsTable).not.toBeVisible();
    });

    test('should block direct URL access for regular user', async ({
      loggedInPage,
    }) => {
      const rbacPage = new RBACPageModel(loggedInPage, ADMIN_URL);

      // Verify user can access dashboard (they are authenticated)
      await loggedInPage.goto(`${ADMIN_URL}/`);
      await expect(
        loggedInPage.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();

      // Manual URL navigation to RBAC page
      await loggedInPage.goto(`${ADMIN_URL}/rbac`);

      // Should see access denied
      await rbacPage.expectAccessDenied();
      await expect(rbacPage.permissionsTable).not.toBeVisible();
    });
  });

  test.describe('Redirect Behavior', () => {
    test('should redirect unauthenticated user to sign-in page', async ({
      page,
      context,
    }) => {
      // Clear any existing session
      await context.clearCookies();

      const rbacPage = new RBACPageModel(page, ADMIN_URL);

      // Unauthenticated user attempts to access RBAC page
      await page.goto(`${ADMIN_URL}/rbac`);

      // Should redirect to sign-in page
      await rbacPage.expectRedirectedToSignIn();

      // RBAC page content should NOT be visible
      await expect(rbacPage.heading).not.toBeVisible();
    });
  });

  test.describe('Admin Access', () => {
    test('should allow admin to access RBAC page', async ({ adminPage }) => {
      const rbacPage = new RBACPageModel(adminPage, ADMIN_URL);

      // Navigate to RBAC page
      await rbacPage.goto();

      // RBAC page should load successfully
      await rbacPage.expectToBeVisible();

      // Permissions table should be visible
      await rbacPage.expectPermissionsTableVisible();

      // Wait for table to fully load
      await rbacPage.waitForTableLoad();

      // All system roles should be displayed
      await rbacPage.expectRoleVisible('Administrator');
      await rbacPage.expectRoleVisible('User');
      await rbacPage.expectRoleVisible('Guest');
    });
  });
});
