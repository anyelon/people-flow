import { test, expect } from '@playwright/test';

/**
 * E2E tests for authentication flow
 * Tests the complete user journey from landing page through signup, login, and logout
 */

test.describe('Authentication Flow', () => {
  const testUser = {
    firstName: 'Test',
    lastName: 'User',
    email: `test.user.${Date.now()}@example.com`,
    password: 'TestPassword123',
  };

  test.beforeEach(async ({ page }) => {
    // Clear localStorage before each test
    await page.goto('http://localhost:3001');
    await page.evaluate(() => localStorage.clear());
  });

  test.describe('Signup Flow', () => {
    test('navigates from landing page to signup', async ({ page }) => {
      // arrange: Start at landing page
      await page.goto('http://localhost:3000');

      // act: Click "Get Started" button
      await page.getByRole('link', { name: /get started/i }).first().click();

      // assert: Should be on signup page
      await expect(page).toHaveURL('http://localhost:3001/signup');
      await expect(
        page.getByRole('heading', { name: /create an account/i })
      ).toBeVisible();
    });

    test('validates email format', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/signup');

      // act: Enter invalid email
      await page.getByLabel(/first name/i).fill('Test');
      await page.getByLabel(/last name/i).fill('User');
      await page.getByLabel('Email').fill('invalid-email');
      await page.getByLabel('Password', { exact: true }).fill('password123');
      await page.getByLabel(/confirm password/i).fill('password123');

      // Try to submit - HTML5 validation should prevent it
      const emailInput = page.getByLabel('Email');
      const validationMessage = await emailInput.evaluate(
        (el: HTMLInputElement) => el.validationMessage
      );

      // assert: HTML5 validation message should exist
      expect(validationMessage).toBeTruthy();
    });

    test('validates password length', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/signup');

      // act: Enter short password
      await page.getByLabel(/first name/i).fill('Test');
      await page.getByLabel(/last name/i).fill('User');
      await page.getByLabel('Email').fill('test@example.com');
      await page.getByLabel('Password', { exact: true }).fill('12345');
      await page.getByLabel(/confirm password/i).fill('12345');
      await page.getByRole('button', { name: /create account/i }).click();

      // assert: Error message should appear
      await expect(
        page.getByText(/password must be at least 6 characters/i)
      ).toBeVisible();
    });

    test('validates password confirmation match', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/signup');

      // act: Enter mismatched passwords
      await page.getByLabel(/first name/i).fill('Test');
      await page.getByLabel(/last name/i).fill('User');
      await page.getByLabel('Email').fill('test@example.com');
      await page.getByLabel('Password', { exact: true }).fill('password123');
      await page.getByLabel(/confirm password/i).fill('different123');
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
        (el: HTMLInputElement) => el.required
      );
      expect(isRequired).toBe(true);
    });

    test('successfully creates account and redirects to dashboard', async ({
      page,
    }) => {
      // arrange
      await page.goto('http://localhost:3001/signup');

      // act: Fill in valid signup form
      await page.getByLabel(/first name/i).fill(testUser.firstName);
      await page.getByLabel(/last name/i).fill(testUser.lastName);
      await page.getByLabel('Email').fill(testUser.email);
      await page.getByLabel('Password', { exact: true }).fill(testUser.password);
      await page.getByLabel(/confirm password/i).fill(testUser.password);
      await page.getByRole('button', { name: /create account/i }).click();

      // assert: Should redirect to dashboard
      await expect(page).toHaveURL('http://localhost:3001/', { timeout: 5000 });
      await expect(
        page.getByRole('heading', { name: /dashboard/i })
      ).toBeVisible();

      // assert: User name should appear in navigation
      await expect(
        page.getByText(`${testUser.firstName} ${testUser.lastName}`)
      ).toBeVisible();
    });

    test('prevents duplicate email registration', async ({ page }) => {
      // arrange: Use admin email (hardcoded sample)
      await page.goto('http://localhost:3001/signup');

      // act: Try to register with existing email
      await page.getByLabel(/first name/i).fill('Test');
      await page.getByLabel(/last name/i).fill('User');
      await page.getByLabel('Email').fill('admin@peopleflow.com');
      await page.getByLabel('Password', { exact: true }).fill('password123');
      await page.getByLabel(/confirm password/i).fill('password123');
      await page.getByRole('button', { name: /create account/i }).click();

      // assert: Error message should appear
      await expect(page.getByText(/email already registered/i)).toBeVisible();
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
        page.getByRole('heading', { name: /welcome back/i })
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
        (el: HTMLInputElement) => el.validationMessage
      );

      // assert: HTML5 validation message should exist
      expect(validationMessage).toBeTruthy();
    });

    test('shows error for invalid credentials', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/login');

      // act: Try to login with wrong credentials
      await page.getByLabel('Email').fill('wrong@example.com');
      await page.getByLabel('Password').fill('wrongpassword');
      await page.getByRole('button', { name: /sign in/i }).click();

      // assert: Error message should appear
      await expect(page.getByText(/invalid email or password/i)).toBeVisible();
    });

    test('successfully logs in with valid credentials', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/login');

      // act: Login with sample admin account
      await page.getByLabel('Email').fill('admin@peopleflow.com');
      await page.getByLabel('Password').fill('admin123');
      await page.getByRole('button', { name: /sign in/i }).click();

      // assert: Should redirect to dashboard
      await expect(page).toHaveURL('http://localhost:3001/', { timeout: 5000 });
      await expect(
        page.getByRole('heading', { name: /dashboard/i })
      ).toBeVisible();

      // assert: User name should appear in navigation
      await expect(page.getByText(/admin user/i)).toBeVisible();
    });

    test('displays test credentials hint', async ({ page }) => {
      // arrange
      await page.goto('http://localhost:3001/login');

      // act & assert: Test credentials should be visible
      await expect(page.getByText(/test account/i)).toBeVisible();
      await expect(page.getByText(/admin@peopleflow\.com/)).toBeVisible();
      await expect(page.getByText(/admin123/)).toBeVisible();
    });
  });

  test.describe('Logout Flow', () => {
    test('successfully logs out and redirects to login', async ({ page }) => {
      // arrange: Login first
      await page.goto('http://localhost:3001/login');
      await page.getByLabel('Email').fill('admin@peopleflow.com');
      await page.getByLabel('Password').fill('admin123');
      await page.getByRole('button', { name: /sign in/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/');

      // act: Click logout button
      await page.getByRole('button', { name: /logout/i }).click();

      // assert: Should redirect to login page
      await expect(page).toHaveURL('http://localhost:3001/login', {
        timeout: 5000,
      });
      await expect(
        page.getByRole('heading', { name: /welcome back/i })
      ).toBeVisible();
    });

    test('clears user session on logout', async ({ page }) => {
      // arrange: Login first
      await page.goto('http://localhost:3001/login');
      await page.getByLabel('Email').fill('admin@peopleflow.com');
      await page.getByLabel('Password').fill('admin123');
      await page.getByRole('button', { name: /sign in/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/');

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
      const journeyUser = {
        firstName: 'Journey',
        lastName: 'Test',
        email: `journey.test.${Date.now()}@example.com`,
        password: 'JourneyPass123',
      };

      // Step 1: Start at landing page
      await page.goto('http://localhost:3000');
      await expect(
        page.getByRole('heading', { name: /modern people management/i })
      ).toBeVisible();

      // Step 2: Navigate to signup
      await page.getByRole('link', { name: /get started/i }).first().click();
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
      await expect(page).toHaveURL('http://localhost:3001/', { timeout: 5000 });
      await expect(
        page.getByRole('heading', { name: /dashboard/i })
      ).toBeVisible();
      await expect(
        page.getByText(`${journeyUser.firstName} ${journeyUser.lastName}`)
      ).toBeVisible();

      // Step 5: Navigate to profile
      await page.getByRole('link', { name: /my account/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/profile');
      await expect(
        page.getByRole('heading', { name: /user profile/i })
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
      await expect(page).toHaveURL('http://localhost:3001/', { timeout: 5000 });
      await expect(
        page.getByRole('heading', { name: /dashboard/i })
      ).toBeVisible();
      await expect(
        page.getByText(`${journeyUser.firstName} ${journeyUser.lastName}`)
      ).toBeVisible();

      // Step 9: Navigate back to landing page via logo
      await page.getByRole('link', { name: /peopleflow/i }).first().click();
      await expect(page).toHaveURL('http://localhost:3000');
      await expect(
        page.getByRole('heading', { name: /modern people management/i })
      ).toBeVisible();
    });
  });

  test.describe('Route Protection', () => {
    test('redirects unauthenticated users to login', async ({ page }) => {
      // arrange: Clear any existing session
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
      // arrange: Login first
      await page.goto('http://localhost:3001/login');
      await page.getByLabel('Email').fill('admin@peopleflow.com');
      await page.getByLabel('Password').fill('admin123');
      await page.getByRole('button', { name: /sign in/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/');

      // act: Try to access login page while authenticated
      await page.goto('http://localhost:3001/login');

      // assert: Should redirect to dashboard
      await expect(page).toHaveURL('http://localhost:3001/', { timeout: 5000 });
    });

    test('allows access to all protected routes when authenticated', async ({
      page,
    }) => {
      // arrange: Login
      await page.goto('http://localhost:3001/login');
      await page.getByLabel('Email').fill('admin@peopleflow.com');
      await page.getByLabel('Password').fill('admin123');
      await page.getByRole('button', { name: /sign in/i }).click();
      await expect(page).toHaveURL('http://localhost:3001/');

      // act & assert: Navigate to various protected routes
      const protectedRoutes = [
        { path: '/profile', heading: /user profile/i },
        { path: '/people', heading: /coming soon/i },
        { path: '/jobs', heading: /coming soon/i },
        { path: '/system', heading: /coming soon/i },
      ];

      for (const route of protectedRoutes) {
        await page.goto(`http://localhost:3001${route.path}`);
        await expect(page).toHaveURL(`http://localhost:3001${route.path}`);
        await expect(page.getByRole('heading', { name: route.heading })).toBeVisible();
      }
    });
  });
});
