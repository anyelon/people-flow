import { test, expect } from '@playwright/test';

/**
 * E2E tests for session termination behavior (T196)
 *
 * Tests that sign-out properly terminates sessions across multiple
 * browser tabs/windows. Validates that Firebase's revokeRefreshTokens
 * invalidates all sessions for a user.
 *
 * Covers:
 * - Session termination across multiple tabs
 * - Session cookie invalidation after sign-out
 * - Cannot access protected routes after session termination
 * - All user sessions terminated on sign-out (multi-device simulation)
 */

test.describe('Session Termination', () => {
  // Generate unique test user for each test run
  // Uses timestamp + random string to ensure uniqueness even with parallel execution
  const generateTestUser = () => ({
    firstName: 'SessionTerm',
    lastName: 'Test',
    email: `session.term.${Date.now()}.${Math.random().toString(36).substring(2, 9)}@example.com`,
    password: 'SessionTermPass123!',
  });

  test('sign-out terminates session across multiple tabs', async ({
    context,
  }) => {
    const testUser = generateTestUser();

    // Step 1: Create two pages in the same context (simulating two tabs)
    const tab1 = await context.newPage();
    const tab2 = await context.newPage();

    // Step 2: Sign up in tab1
    await tab1.goto('http://localhost:3001/signup');
    await tab1.getByLabel(/first name/i).fill(testUser.firstName);
    await tab1.getByLabel(/last name/i).fill(testUser.lastName);
    await tab1.getByLabel('Email').fill(testUser.email);
    await tab1.getByLabel('Password', { exact: true }).fill(testUser.password);
    await tab1.getByLabel(/confirm password/i).fill(testUser.password);
    await tab1.getByRole('button', { name: /create account/i }).click();

    // Step 3: Verify tab1 is authenticated
    await expect(tab1).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });
    await expect(
      tab1.getByRole('heading', { name: /user profile/i }),
    ).toBeVisible();

    // Step 4: Navigate to dashboard in tab2 (should be authenticated via shared session)
    await tab2.goto('http://localhost:3001/');
    await expect(tab2).toHaveURL('http://localhost:3001/', { timeout: 5000 });
    await expect(
      tab2.getByRole('heading', { name: /dashboard/i }),
    ).toBeVisible();

    // Step 5: Sign out from tab1
    await tab1.getByRole('button', { name: /logout/i }).click();
    await expect(tab1).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });

    // Step 6: Verify tab2 session is also terminated
    // Reload tab2 to trigger middleware check
    await tab2.reload();

    // Should redirect to login since session was revoked
    await expect(tab2).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });

    // Cleanup
    await tab1.close();
    await tab2.close();
  });

  test('session cookie is cleared after sign-out', async ({ context }) => {
    const testUser = generateTestUser();
    const page = await context.newPage();

    // Step 1: Create account
    await page.goto('http://localhost:3001/signup');
    await page.getByLabel(/first name/i).fill(testUser.firstName);
    await page.getByLabel(/last name/i).fill(testUser.lastName);
    await page.getByLabel('Email').fill(testUser.email);
    await page.getByLabel('Password', { exact: true }).fill(testUser.password);
    await page.getByLabel(/confirm password/i).fill(testUser.password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });

    // Step 2: Verify session cookie exists
    let cookies = await context.cookies();
    let sessionCookie = cookies.find(
      (cookie) => cookie.name === 'session' && cookie.domain === 'localhost',
    );
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);

    // Step 3: Sign out
    await page.getByRole('button', { name: /logout/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });

    // Step 4: Verify session cookie is cleared
    cookies = await context.cookies();
    sessionCookie = cookies.find(
      (cookie) => cookie.name === 'session' && cookie.domain === 'localhost',
    );

    // Cookie should either be undefined or have Max-Age=0
    if (sessionCookie) {
      // If cookie still exists, it should be expired (Max-Age=0)
      expect(sessionCookie.expires).toBeLessThanOrEqual(
        Math.floor(Date.now() / 1000),
      );
    } else {
      // Cookie is completely removed, which is the expected behavior
      expect(sessionCookie).toBeUndefined();
    }

    // Cleanup
    await page.close();
  });

  test('cannot access protected routes after session termination', async ({
    context,
  }) => {
    const testUser = generateTestUser();
    const page = await context.newPage();

    // Step 1: Create account
    await page.goto('http://localhost:3001/signup');
    await page.getByLabel(/first name/i).fill(testUser.firstName);
    await page.getByLabel(/last name/i).fill(testUser.lastName);
    await page.getByLabel('Email').fill(testUser.email);
    await page.getByLabel('Password', { exact: true }).fill(testUser.password);
    await page.getByLabel(/confirm password/i).fill(testUser.password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });

    // Step 2: Navigate to dashboard to test profile access
    await page.goto('http://localhost:3001/');

    // Step 2: Sign out
    await page.getByRole('button', { name: /logout/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });

    // Step 3: Try to access various protected routes
    const protectedRoutes = ['/', '/profile', '/people', '/jobs', '/system'];

    for (const route of protectedRoutes) {
      await page.goto(`http://localhost:3001${route}`);
      // Should redirect to login for all protected routes
      await expect(page).toHaveURL('http://localhost:3001/login', {
        timeout: 5000,
      });
    }

    // Cleanup
    await page.close();
  });

  test('sign-out from one device terminates all sessions (multi-device simulation)', async ({
    browser,
  }) => {
    const testUser = generateTestUser();

    // Create two separate contexts (simulating two different devices/browsers)
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();

    const device1 = await context1.newPage();
    const device2 = await context2.newPage();

    // Step 1: Sign up from device1
    await device1.goto('http://localhost:3001/signup');
    await device1.getByLabel(/first name/i).fill(testUser.firstName);
    await device1.getByLabel(/last name/i).fill(testUser.lastName);
    await device1.getByLabel('Email').fill(testUser.email);
    await device1
      .getByLabel('Password', { exact: true })
      .fill(testUser.password);
    await device1.getByLabel(/confirm password/i).fill(testUser.password);
    await device1.getByRole('button', { name: /create account/i }).click();
    await expect(device1).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });

    // Step 2: Navigate to dashboard on device1 to be at dashboard before login on device2
    await device1.goto('http://localhost:3001/');
    await expect(
      device1.getByRole('heading', { name: /dashboard/i }),
    ).toBeVisible();

    // Step 3: Sign in from device2 (same user)
    await device2.goto('http://localhost:3001/login');
    await device2.getByLabel('Email').fill(testUser.email);
    await device2.getByLabel('Password').fill(testUser.password);
    await device2.getByRole('button', { name: /sign in/i }).click();
    await expect(device2).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });

    // Step 4: Verify both devices are authenticated
    await expect(
      device1.getByRole('heading', { name: /dashboard/i }),
    ).toBeVisible();
    await expect(
      device2.getByRole('heading', { name: /user profile/i }),
    ).toBeVisible();

    // Step 5: Sign out from device1
    await device1.getByRole('button', { name: /logout/i }).click();
    await expect(device1).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });

    // Step 6: Wait a moment for Firebase token revocation to propagate
    await device2.waitForTimeout(1000);

    // Step 7: Verify device2 session is also terminated
    // Reload device2 to trigger middleware check
    await device2.reload();

    // Should redirect to login since all refresh tokens were revoked
    await expect(device2).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });

    // Cleanup
    await device1.close();
    await device2.close();
    await context1.close();
    await context2.close();
  });

  test('new sign-in works after session termination', async ({ context }) => {
    const testUser = generateTestUser();
    const page = await context.newPage();

    // Step 1: Create account
    await page.goto('http://localhost:3001/signup');
    await page.getByLabel(/first name/i).fill(testUser.firstName);
    await page.getByLabel(/last name/i).fill(testUser.lastName);
    await page.getByLabel('Email').fill(testUser.email);
    await page.getByLabel('Password', { exact: true }).fill(testUser.password);
    await page.getByLabel(/confirm password/i).fill(testUser.password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });

    // Step 2: Sign out
    await page.getByRole('button', { name: /logout/i }).click();
    await expect(page).toHaveURL('http://localhost:3001/login', {
      timeout: 5000,
    });

    // Step 3: Sign in again (should create new session)
    await page.getByLabel('Email').fill(testUser.email);
    await page.getByLabel('Password').fill(testUser.password);
    await page.getByRole('button', { name: /sign in/i }).click();

    // Step 4: Verify successful sign-in with new session
    await expect(page).toHaveURL('http://localhost:3001/profile', {
      timeout: 10000,
    });
    await expect(
      page.getByRole('heading', { name: /user profile/i }),
    ).toBeVisible();

    // Step 5: Verify new session cookie exists
    const cookies = await context.cookies();
    const sessionCookie = cookies.find(
      (cookie) => cookie.name === 'session' && cookie.domain === 'localhost',
    );
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);

    // Cleanup
    await page.close();
  });
});
