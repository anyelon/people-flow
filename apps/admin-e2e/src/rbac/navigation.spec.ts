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
import { LoginPageModel } from '../page-models/login-page-model';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3002';

// Use pre-seeded users from global setup
const TEST_ADMIN_USER = {
  email: 'admin@example.com',
  password: 'Admin@1234',
};

const TEST_REGULAR_USER = {
  email: 'user@example.com',
  password: 'User@1234',
};

const TEST_GUEST_USER = {
  email: 'guest@example.com',
  password: 'Guest@1234',
};

test.describe('RBAC: Navigation Menu Visibility', () => {
  test('should show RBAC Management menu item for admin users', async ({
    page,
  }) => {
    const loginPage = new LoginPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user (pre-seeded in global setup)
    await loginPage.goto();
    await loginPage.login(TEST_ADMIN_USER);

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
    const loginPage = new LoginPageModel(page, ADMIN_URL);

    // GIVEN an authenticated user with 'user' role (pre-seeded in global setup)
    await loginPage.goto();
    await loginPage.login(TEST_REGULAR_USER);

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
    const loginPage = new LoginPageModel(page, ADMIN_URL);

    // GIVEN an authenticated guest user (pre-seeded in global setup)
    await loginPage.goto();
    await loginPage.login(TEST_GUEST_USER);

    // WHEN viewing the navigation menu
    // THEN RBAC Management menu item should NOT be visible
    const rbacMenuItem = page.locator('nav a[href="/rbac"]');
    await expect(rbacMenuItem).not.toBeVisible();
  });

  test('should position RBAC Management menu item after People item', async ({
    page,
  }) => {
    const loginPage = new LoginPageModel(page, ADMIN_URL);

    // GIVEN an authenticated admin user (pre-seeded in global setup)
    await loginPage.goto();
    await loginPage.login(TEST_ADMIN_USER);

    // WHEN viewing the navigation menu
    const navLinks = page.locator('nav a');

    // THEN both RBAC and People items should exist
    const rbacMenuItem = page.locator('nav a[href="/rbac"]');
    const peopleMenuItem = page.locator('nav a[href="/people"]');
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
