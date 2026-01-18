/**
 * E2E Test Suite: RBAC Navigation Menu Visibility (T195)
 *
 * Purpose: Verify that the "RBAC Management" navigation menu item is only visible
 * to admin users and hidden from non-admin users.
 *
 * Test Strategy:
 * - Create admin user - verify RBAC menu visible
 * - Create regular user - verify RBAC menu hidden
 * - Verify menu icon and text
 * - Verify menu link functionality
 *
 * Uses mandatory Page Object Model pattern for all page interactions.
 */

import { test, expect } from '@playwright/test';
import { SignUpPageModel } from '../page-models/sign-up-page-model';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3001';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

test.describe('RBAC: Navigation Menu Visibility', () => {
  test('should show RBAC Management menu item for admin users', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);

    // GIVEN an authenticated user with 'admin' role
    const adminUser = {
      firstName: 'Admin',
      lastName: 'User',
      email: `admin-nav-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      password: 'AdminPass123!',
    };

    await signUpPage.goto();
    await signUpPage.signUp(adminUser);

    // Wait for successful registration and redirect
    await page.waitForURL(/\/(dashboard|profile|\/)/);

    // Update user role to admin via API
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

    // Refresh page to get updated role
    await page.reload();
    await page.waitForLoadState('networkidle');

    // WHEN viewing the navigation menu
    // THEN RBAC Management menu item should be visible
    const rbacMenuItem = page.locator('nav a[href="/rbac"]');
    await expect(rbacMenuItem).toBeVisible();

    // Verify menu item text
    await expect(rbacMenuItem).toContainText('RBAC Management');

    // Verify Shield icon is present
    const shieldIcon = rbacMenuItem.locator('svg');
    await expect(shieldIcon).toBeVisible();

    // WHEN clicking the RBAC menu item
    await rbacMenuItem.click();

    // THEN should navigate to RBAC page
    await expect(page).toHaveURL(/\/rbac/);
    await expect(
      page.getByRole('heading', { name: 'RBAC Management' }),
    ).toBeVisible();
  });

  test('should hide RBAC Management menu item for non-admin users', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);

    // GIVEN an authenticated user with 'user' role (non-admin)
    const regularUser = {
      firstName: 'Regular',
      lastName: 'User',
      email: `user-nav-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      password: 'UserPass123!',
    };

    await signUpPage.goto();
    await signUpPage.signUp(regularUser);

    // Wait for successful registration and redirect
    await page.waitForURL(/\/(dashboard|profile|\/)/);

    // User role defaults to 'user', no need to update

    // Refresh page to ensure navigation is loaded
    await page.reload();
    await page.waitForLoadState('networkidle');

    // WHEN viewing the navigation menu
    // THEN RBAC Management menu item should NOT be visible
    const rbacMenuItem = page.locator('nav a[href="/rbac"]');
    await expect(rbacMenuItem).not.toBeVisible();

    // WHEN attempting to navigate directly to RBAC page
    await page.goto(`${ADMIN_URL}/rbac`);

    // THEN should show access denied message
    await expect(
      page.getByRole('heading', { name: 'Access Denied' }),
    ).toBeVisible();
    await expect(
      page.getByText(/only accessible to administrators/i),
    ).toBeVisible();
  });

  test('should hide RBAC Management menu item for guest users', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);

    // GIVEN an authenticated user with 'guest' role
    const guestUser = {
      firstName: 'Guest',
      lastName: 'User',
      email: `guest-nav-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      password: 'GuestPass123!',
    };

    await signUpPage.goto();
    await signUpPage.signUp(guestUser);

    // Wait for successful registration and redirect
    await page.waitForURL(/\/(dashboard|profile|\/)/);

    // Update user role to guest via API
    await page.evaluate(
      async ({ apiUrl, email }) => {
        const response = await fetch(`${apiUrl}/api/test/set-role`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role: 'guest' }),
          credentials: 'include',
        });
        if (!response.ok) {
          throw new Error('Failed to set guest role');
        }
      },
      { apiUrl: API_URL, email: guestUser.email },
    );

    // Refresh page to get updated role
    await page.reload();
    await page.waitForLoadState('networkidle');

    // WHEN viewing the navigation menu
    // THEN RBAC Management menu item should NOT be visible
    const rbacMenuItem = page.locator('nav a[href="/rbac"]');
    await expect(rbacMenuItem).not.toBeVisible();
  });

  test('should position RBAC Management menu item after People item', async ({
    page,
  }) => {
    const signUpPage = new SignUpPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user
    const adminUser = {
      firstName: 'Admin',
      lastName: 'User',
      email: `admin-position-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      password: 'AdminPass123!',
    };

    await signUpPage.goto();
    await signUpPage.signUp(adminUser);
    await page.waitForURL(/\/(dashboard|profile|\/)/);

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

    // WHEN viewing the navigation menu
    // THEN RBAC Management should be positioned after People
    const navLinks = page.locator('nav a');
    const rbacIndex = await navLinks.locator('[href="/rbac"]').count();
    const peopleIndex = await navLinks.locator('[href="/people"]').count();

    // Both items should exist
    expect(rbacIndex).toBe(1);
    expect(peopleIndex).toBe(1);

    // Get all nav items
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
