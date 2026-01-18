import { test, expect } from '@playwright/test';

/**
 * E2E tests for authentication flow
 *
 * Tests the complete user journey from landing page through signup, login, and logout.
 * Uses Firebase Auth (via emulator in development) for real authentication.
 */

test.describe('Authentication Flow', () => {
  // Generate unique test user for each test run
  // Uses timestamp + random string to ensure uniqueness even with parallel execution
  const generateTestUser = () => ({
    firstName: 'Test',
    lastName: 'User',
    email: `test.user.${Date.now()}.${Math.random().toString(36).substring(2, 9)}@example.com`,
    password: 'TestPassword123!',
  });

  test.beforeEach(async ({ page, context }) => {
    // Clear cookies and localStorage before each test
    await context.clearCookies();
    await page.goto('http://localhost:3001');
    await page.evaluate(() => localStorage.clear());
  });

  test.describe('Signup Flow', () => {
    test('navigates from landing page to signup', async ({ page }) => {
      // arrange: Start at landing page
      await page.goto('http://localhost:3000');

      // act: Click "Get Started" button
      await page
        .getByRole('link', { name: /get started/i })
        .first()
        .click();

      // assert: Should be on signup page
      await expect(page).toHaveURL('http://localhost:3001/signup');
      await expect(
        page.getByRole('heading', { name: /create an account/i }),
      ).toBeVisible();
    });

    test('validates email format', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/signup');

      // act: Enter invalid email
      await page.getByLabel(/first name/i).fill('Test');
      await page.getByLabel(/last name/i).fill('User');
      await page.getByLabel('Email').fill('invalid-email');
      await page.getByLabel('Password', { exact: true }).fill('Password123!');
      await page.getByLabel(/confirm password/i).fill('Password123!');

      // Try to submit - HTML5 validation should prevent it
      const emailInput = page.getByLabel('Email');
      const validationMessage = await emailInput.evaluate(
        (el: HTMLInputElement) => el.validationMessage,
      );

      // assert: HTML5 validation message should exist
      expect(validationMessage).toBeTruthy();
    });

    test('validates password complexity (FR-004)', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/signup');

      // act: Enter weak password
      await page.getByLabel(/first name/i).fill('Test');
      await page.getByLabel(/last name/i).fill('User');
      await page.getByLabel('Email').fill('test@example.com');
      await page.getByLabel('Password', { exact: true }).fill('weak');
      await page.getByLabel(/confirm password/i).fill('weak');
      await page.getByRole('button', { name: /create account/i }).click();

      // assert: Error message should appear for password requirements
      // Fastify returns: "body/password must NOT have fewer than 8 characters"
      await expect(
        page.getByText(/password.*8.*characters|fewer than 8/i),
      ).toBeVisible();
    });

    test('validates password confirmation match', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/signup');

      // act: Enter mismatched passwords
      await page.getByLabel(/first name/i).fill('Test');
      await page.getByLabel(/last name/i).fill('User');
      await page.getByLabel('Email').fill('test@example.com');
      await page.getByLabel('Password', { exact: true }).fill('Password123!');
      await page.getByLabel(/confirm password/i).fill('Different123!');
      await page.getByRole('button', { name: /create account/i }).click();

      // assert: Error message should appear
      await expect(page.getByText(/passwords do not match/i)).toBeVisible();
    });

    test('validates all required fields', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/signup');

      // act: Try to submit without filling fields
      await page.getByRole('button', { name: /create account/i }).click();

      // assert: HTML5 required validation should prevent submission
      const firstNameInput = page.getByLabel(/first name/i);
      const isRequired = await firstNameInput.evaluate(
        (el: HTMLInputElement) => el.required,
      );
      expect(isRequired).toBe(true);
    });

    test('successfully creates account and redirects to dashboard', async ({
      page,
    }) => {
      const testUser = generateTestUser();

      // arrange
      await page.goto('http://localhost:3001/signup');

      // act: Fill in valid signup form
      await page.getByLabel(/first name/i).fill(testUser.firstName);
      await page.getByLabel(/last name/i).fill(testUser.lastName);
      await page.getByLabel('Email').fill(testUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill(testUser.password);
      await page.getByLabel(/confirm password/i).fill(testUser.password);
      await page.getByRole('button', { name: /create account/i }).click();

      // assert: Should redirect to dashboard
      await expect(page).toHaveURL('http://localhost:3001/', {
        timeout: 10000,
      });
      await expect(
        page.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();

      // assert: User name should appear in navigation
      await expect(
        page.getByText(`${testUser.firstName} ${testUser.lastName}`),
      ).toBeVisible();
    });

    test('prevents duplicate email registration', async ({ page, context }) => {
      const testUser = generateTestUser();

      // arrange: First, create an account
      await page.goto('http://localhost:3001/signup');
      await page.getByLabel(/first name/i).fill(testUser.firstName);
      await page.getByLabel(/last name/i).fill(testUser.lastName);
      await page.getByLabel('Email').fill(testUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill(testUser.password);
      await page.getByLabel(/confirm password/i).fill(testUser.password);
      await page.getByRole('button', { name: /create account/i }).click();

      // Wait for successful registration and logout
      await expect(page).toHaveURL('http://localhost:3001/', {
        timeout: 10000,
      });
      await page.getByRole('button', { name: /logout/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/login', {
        timeout: 5000,
      });

      // Clear cookies for fresh session
      await context.clearCookies();

      // act: Try to register again with the same email
      await page.goto('http://localhost:3001/signup');
      await page.getByLabel(/first name/i).fill('Different');
      await page.getByLabel(/last name/i).fill('Name');
      await page.getByLabel('Email').fill(testUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill('DifferentPass123!');
      await page.getByLabel(/confirm password/i).fill('DifferentPass123!');
      await page.getByRole('button', { name: /create account/i }).click();

      // assert: Error message should appear
      await expect(
        page.getByText(/email.*already|account.*exists/i),
      ).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Login Flow', () => {
    test('navigates from landing page to login', async ({ page }) => {
      // arrange: Start at landing page
      await page.goto('http://localhost:3000');

      // act: Click "Login" link
      await page.getByRole('link', { name: /^login$/i }).click();

      // assert: Should be on login page
      await expect(page).toHaveURL('http://localhost:3001/login');
      await expect(
        page.getByRole('heading', { name: /welcome back/i }),
      ).toBeVisible();
    });

    test('validates email format on login', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/login');

      // act: Enter invalid email
      await page.getByLabel('Email').fill('invalid-email');
      await page.getByLabel('Password').fill('password123');

      // Try to submit - HTML5 validation should prevent it
      const emailInput = page.getByLabel('Email');
      const validationMessage = await emailInput.evaluate(
        (el: HTMLInputElement) => el.validationMessage,
      );

      // assert: HTML5 validation message should exist
      expect(validationMessage).toBeTruthy();
    });

    test('shows error for invalid credentials', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/login');

      // act: Try to login with wrong credentials
      await page.getByLabel('Email').fill('nonexistent@example.com');
      await page.getByLabel('Password').fill('wrongpassword');
      await page.getByRole('button', { name: /sign in/i }).click();

      // assert: Error message should appear
      await expect(
        page.getByText(/invalid|incorrect|not found|failed/i),
      ).toBeVisible({ timeout: 10000 });
    });

    test('successfully logs in with valid credentials', async ({ page }) => {
      const testUser = generateTestUser();

      // arrange: First create an account
      await page.goto('http://localhost:3001/signup');
      await page.getByLabel(/first name/i).fill(testUser.firstName);
      await page.getByLabel(/last name/i).fill(testUser.lastName);
      await page.getByLabel('Email').fill(testUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill(testUser.password);
      await page.getByLabel(/confirm password/i).fill(testUser.password);
      await page.getByRole('button', { name: /create account/i }).click();

      // Wait for dashboard and logout
      await expect(page).toHaveURL('http://localhost:3001/', {
        timeout: 10000,
      });
      await page.getByRole('button', { name: /logout/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/login');

      // act: Login with the created account
      await page.getByLabel('Email').fill(testUser.email);
      await page.getByLabel('Password').fill(testUser.password);
      await page.getByRole('button', { name: /sign in/i }).click();

      // assert: Should redirect to dashboard
      await expect(page).toHaveURL('http://localhost:3001/', {
        timeout: 10000,
      });
      await expect(
        page.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();

      // assert: User name should appear in navigation
      await expect(
        page.getByText(`${testUser.firstName} ${testUser.lastName}`),
      ).toBeVisible();
    });
  });

  test.describe('Logout Flow', () => {
    test('successfully logs out and redirects to login', async ({ page }) => {
      const testUser = generateTestUser();

      // arrange: Create account and login
      await page.goto('http://localhost:3001/signup');
      await page.getByLabel(/first name/i).fill(testUser.firstName);
      await page.getByLabel(/last name/i).fill(testUser.lastName);
      await page.getByLabel('Email').fill(testUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill(testUser.password);
      await page.getByLabel(/confirm password/i).fill(testUser.password);
      await page.getByRole('button', { name: /create account/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/', {
        timeout: 10000,
      });

      // act: Click logout button
      await page.getByRole('button', { name: /logout/i }).click();

      // assert: Should redirect to login page
      await expect(page).toHaveURL('http://localhost:3001/login', {
        timeout: 5000,
      });
      await expect(
        page.getByRole('heading', { name: /welcome back/i }),
      ).toBeVisible();
    });

    test('clears user session on logout', async ({ page }) => {
      const testUser = generateTestUser();

      // arrange: Create account and login
      await page.goto('http://localhost:3001/signup');
      await page.getByLabel(/first name/i).fill(testUser.firstName);
      await page.getByLabel(/last name/i).fill(testUser.lastName);
      await page.getByLabel('Email').fill(testUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill(testUser.password);
      await page.getByLabel(/confirm password/i).fill(testUser.password);
      await page.getByRole('button', { name: /create account/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/', {
        timeout: 10000,
      });

      // act: Logout
      await page.getByRole('button', { name: /logout/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/login');

      // assert: Trying to access dashboard should redirect to login
      await page.goto('http://localhost:3001/');
      await expect(page).toHaveURL('http://localhost:3001/login', {
        timeout: 5000,
      });
    });
  });

  test.describe('Complete User Journey', () => {
    test('completes full flow: landing → signup → dashboard → logout → login → dashboard', async ({
      page,
    }) => {
      const journeyUser = generateTestUser();

      // Step 1: Start at landing page
      await page.goto('http://localhost:3000');
      await expect(
        page.getByRole('heading', { name: /modern people management/i }),
      ).toBeVisible();

      // Step 2: Navigate to signup
      await page
        .getByRole('link', { name: /get started/i })
        .first()
        .click();
      await expect(page).toHaveURL('http://localhost:3001/signup');

      // Step 3: Create account
      await page.getByLabel(/first name/i).fill(journeyUser.firstName);
      await page.getByLabel(/last name/i).fill(journeyUser.lastName);
      await page.getByLabel('Email').fill(journeyUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill(journeyUser.password);
      await page.getByLabel(/confirm password/i).fill(journeyUser.password);
      await page.getByRole('button', { name: /create account/i }).click();

      // Step 4: Verify redirect to dashboard
      await expect(page).toHaveURL('http://localhost:3001/', {
        timeout: 10000,
      });
      await expect(
        page.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();
      await expect(
        page.getByText(`${journeyUser.firstName} ${journeyUser.lastName}`),
      ).toBeVisible();

      // Step 5: Navigate to profile
      await page.getByRole('link', { name: /my account/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/profile');
      await expect(
        page.getByRole('heading', { name: /user profile/i }),
      ).toBeVisible();

      // Step 6: Logout
      await page.getByRole('button', { name: /logout/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/login', {
        timeout: 5000,
      });

      // Step 7: Login again with same credentials
      await page.getByLabel('Email').fill(journeyUser.email);
      await page.getByLabel('Password').fill(journeyUser.password);
      await page.getByRole('button', { name: /sign in/i }).click();

      // Step 8: Verify successful login to dashboard
      await expect(page).toHaveURL('http://localhost:3001/', {
        timeout: 10000,
      });
      await expect(
        page.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();
      await expect(
        page.getByText(`${journeyUser.firstName} ${journeyUser.lastName}`),
      ).toBeVisible();

      // Step 9: Navigate back to landing page via logo
      await page
        .getByRole('link', { name: /peopleflow/i })
        .first()
        .click();
      await expect(page).toHaveURL('http://localhost:3000');
      await expect(
        page.getByRole('heading', { name: /modern people management/i }),
      ).toBeVisible();
    });
  });

  test.describe('Route Protection', () => {
    test('redirects unauthenticated users to login', async ({
      page,
      context,
    }) => {
      // arrange: Clear any existing session
      await context.clearCookies();
      await page.goto('http://localhost:3001');
      await page.evaluate(() => localStorage.clear());

      // act: Try to access protected route
      await page.goto('http://localhost:3001/');

      // assert: Should redirect to login
      await expect(page).toHaveURL('http://localhost:3001/login', {
        timeout: 5000,
      });
    });

    test('redirects authenticated users away from login page', async ({
      page,
    }) => {
      const testUser = generateTestUser();

      // arrange: Create account to get authenticated
      await page.goto('http://localhost:3001/signup');
      await page.getByLabel(/first name/i).fill(testUser.firstName);
      await page.getByLabel(/last name/i).fill(testUser.lastName);
      await page.getByLabel('Email').fill(testUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill(testUser.password);
      await page.getByLabel(/confirm password/i).fill(testUser.password);
      await page.getByRole('button', { name: /create account/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/', {
        timeout: 10000,
      });

      // act: Try to access login page while authenticated
      await page.goto('http://localhost:3001/login');

      // assert: Should redirect to dashboard
      await expect(page).toHaveURL('http://localhost:3001/', { timeout: 5000 });
    });

    test('allows access to all protected routes when authenticated', async ({
      page,
    }) => {
      const testUser = generateTestUser();

      // arrange: Create account
      await page.goto('http://localhost:3001/signup');
      await page.getByLabel(/first name/i).fill(testUser.firstName);
      await page.getByLabel(/last name/i).fill(testUser.lastName);
      await page.getByLabel('Email').fill(testUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill(testUser.password);
      await page.getByLabel(/confirm password/i).fill(testUser.password);
      await page.getByRole('button', { name: /create account/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/', {
        timeout: 10000,
      });

      // act & assert: Navigate to various protected routes
      // Each page has an h1 with title (e.g., "People") and placeholder pages have h3 "Coming Soon"
      const protectedRoutes = [
        { path: '/profile', heading: /user profile/i },
        { path: '/people', title: 'People' },
        { path: '/jobs', title: 'Jobs' },
        { path: '/system', title: 'System' },
      ];

      for (const route of protectedRoutes) {
        await page.goto(`http://localhost:3001${route.path}`);
        await expect(page).toHaveURL(`http://localhost:3001${route.path}`);
        // Wait for page to load - check for the page title h1 or specific heading
        const heading = route.heading
          ? page.getByRole('heading', { name: route.heading })
          : page.getByRole('heading', { level: 1, name: route.title });
        await expect(heading).toBeVisible();
      }
    });
  });
});
