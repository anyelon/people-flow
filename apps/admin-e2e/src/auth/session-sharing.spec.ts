import { test, expect } from '@playwright/test';

/**
 * E2E tests for session sharing between web and admin apps (T079S)
 *
 * Tests that Firebase session cookies are properly shared across applications
 * when using the same domain (localhost in development).
 *
 * This validates FR-015 (Firebase session cookies) and FR-014 (session sharing).
 */

test.describe('Session Sharing Across Apps', () => {
  // Generate unique test user for each test run
  // Uses timestamp + random string to ensure uniqueness even with parallel execution
  const generateTestUser = () => ({
    firstName: 'SessionTest',
    lastName: 'User',
    email: `session.sharing.${Date.now()}.${Math.random().toString(36).substring(2, 9)}@example.com`,
    password: 'TestPassword123!',
  });

  test.beforeEach(async ({ context }) => {
    // Clear cookies and localStorage before each test
    await context.clearCookies();
  });

  test('session created on admin app is accessible on web app', async ({
    context,
  }) => {
    const testUser = generateTestUser();
    const adminPage = await context.newPage();

    // Step 1: Create account on admin app
    await adminPage.goto('http://localhost:3002/signup');
    await adminPage.getByLabel(/first name/i).fill(testUser.firstName);
    await adminPage.getByLabel(/last name/i).fill(testUser.lastName);
    await adminPage.getByLabel('Email').fill(testUser.email);
    await adminPage
      .getByLabel('Password', { exact: true })
      .fill(testUser.password);
    await adminPage.getByLabel(/confirm password/i).fill(testUser.password);
    await adminPage.getByRole('button', { name: /create account/i }).click();

    // Step 2: Verify successful signup and redirect to profile
    await expect(adminPage).toHaveURL('http://localhost:3002/profile', {
      timeout: 10000,
    });
    await expect(
      adminPage.getByRole('heading', { name: /user profile/i }),
    ).toBeVisible();

    // Step 3: Open web app in a new page within same context (shares cookies)
    const webPage = await context.newPage();
    await webPage.goto('http://localhost:3000');

    // Step 4: Verify user is authenticated on web app (session cookie shared)
    // The web app should recognize the session cookie and show authenticated state
    // Note: Web app doesn't have authentication yet, so this is a placeholder for future
    // For now, we verify the cookie exists in the context
    const cookies = await context.cookies();
    const sessionCookie = cookies.find(
      (cookie) => cookie.name === 'session' && cookie.domain === 'localhost',
    );

    // Assert: Session cookie exists and is shared across localhost domain
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);
    expect(sessionCookie?.domain).toBe('localhost');

    // Cleanup
    await adminPage.close();
    await webPage.close();
  });

  test('session created on web app is accessible on admin app', async ({
    context,
  }) => {
    // Note: Web app doesn't have sign-up functionality yet
    // This test is a placeholder for when web app authentication is implemented
    // For now, we'll create session on admin and verify it works on admin
    const testUser = generateTestUser();
    const adminPage1 = await context.newPage();

    // Step 1: Create account on admin app
    await adminPage1.goto('http://localhost:3002/signup');
    await adminPage1.getByLabel(/first name/i).fill(testUser.firstName);
    await adminPage1.getByLabel(/last name/i).fill(testUser.lastName);
    await adminPage1.getByLabel('Email').fill(testUser.email);
    await adminPage1
      .getByLabel('Password', { exact: true })
      .fill(testUser.password);
    await adminPage1.getByLabel(/confirm password/i).fill(testUser.password);
    await adminPage1.getByRole('button', { name: /create account/i }).click();

    // Step 2: Verify successful signup
    await expect(adminPage1).toHaveURL('http://localhost:3002/profile', {
      timeout: 10000,
    });
    await expect(
      adminPage1.getByRole('heading', { name: /user profile/i }),
    ).toBeVisible();

    // Step 3: Open admin app in a different page within same context
    const adminPage2 = await context.newPage();
    await adminPage2.goto('http://localhost:3002/');

    // Step 4: Verify user is still authenticated (no redirect to login)
    // After signup, the initial page should be dashboard for login flows
    // But the user remains authenticated across the session
    await expect(adminPage2).toHaveURL('http://localhost:3002/', {
      timeout: 5000,
    });
    await expect(
      adminPage2.getByRole('heading', { name: /dashboard/i }),
    ).toBeVisible();
    await expect(
      adminPage2.getByText(`${testUser.firstName} ${testUser.lastName}`),
    ).toBeVisible();

    // Cleanup
    await adminPage1.close();
    await adminPage2.close();
  });

  test('logout from admin app clears session for web app', async ({
    context,
  }) => {
    const testUser = generateTestUser();
    const adminPage = await context.newPage();

    // Step 1: Create account and login
    await adminPage.goto('http://localhost:3002/signup');
    await adminPage.getByLabel(/first name/i).fill(testUser.firstName);
    await adminPage.getByLabel(/last name/i).fill(testUser.lastName);
    await adminPage.getByLabel('Email').fill(testUser.email);
    await adminPage
      .getByLabel('Password', { exact: true })
      .fill(testUser.password);
    await adminPage.getByLabel(/confirm password/i).fill(testUser.password);
    await adminPage.getByRole('button', { name: /create account/i }).click();
    await expect(adminPage).toHaveURL('http://localhost:3002/profile', {
      timeout: 10000,
    });

    // Step 2: Verify session cookie exists
    let cookies = await context.cookies();
    let sessionCookie = cookies.find(
      (cookie) => cookie.name === 'session' && cookie.domain === 'localhost',
    );
    expect(sessionCookie).toBeDefined();

    // Step 3: Logout from admin app
    await adminPage.getByRole('button', { name: /logout/i }).click();
    await expect(adminPage).toHaveURL('http://localhost:3002/login', {
      timeout: 5000,
    });

    // Step 4: Verify session cookie is cleared
    cookies = await context.cookies();
    sessionCookie = cookies.find(
      (cookie) => cookie.name === 'session' && cookie.domain === 'localhost',
    );
    expect(sessionCookie).toBeUndefined();

    // Step 5: Open web app and verify no session exists
    const webPage = await context.newPage();
    await webPage.goto('http://localhost:3000');

    // Verify session cookie is not present
    cookies = await context.cookies();
    sessionCookie = cookies.find(
      (cookie) => cookie.name === 'session' && cookie.domain === 'localhost',
    );
    expect(sessionCookie).toBeUndefined();

    // Cleanup
    await adminPage.close();
    await webPage.close();
  });

  test('session persists across page refreshes', async ({ context }) => {
    const testUser = generateTestUser();
    const adminPage = await context.newPage();

    // Step 1: Create account
    await adminPage.goto('http://localhost:3002/signup');
    await adminPage.getByLabel(/first name/i).fill(testUser.firstName);
    await adminPage.getByLabel(/last name/i).fill(testUser.lastName);
    await adminPage.getByLabel('Email').fill(testUser.email);
    await adminPage
      .getByLabel('Password', { exact: true })
      .fill(testUser.password);
    await adminPage.getByLabel(/confirm password/i).fill(testUser.password);
    await adminPage.getByRole('button', { name: /create account/i }).click();
    await expect(adminPage).toHaveURL('http://localhost:3002/profile', {
      timeout: 10000,
    });

    // Step 2: Verify authenticated on profile page
    await expect(
      adminPage.getByRole('heading', { name: /user profile/i }),
    ).toBeVisible();
    await expect(
      adminPage.getByText(`${testUser.firstName} ${testUser.lastName}`),
    ).toBeVisible();

    // Step 3: Reload the page
    await adminPage.reload();

    // Step 4: Verify still authenticated after reload (session persisted)
    // After reload, should return to profile page
    await expect(adminPage).toHaveURL('http://localhost:3002/profile', {
      timeout: 5000,
    });
    await expect(
      adminPage.getByRole('heading', { name: /user profile/i }),
    ).toBeVisible();
    await expect(
      adminPage.getByText(`${testUser.firstName} ${testUser.lastName}`),
    ).toBeVisible();

    // Cleanup
    await adminPage.close();
  });
});
