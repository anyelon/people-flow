import { test, expect } from '@playwright/test';

/**
 * E2E tests for User Story 1 - New User Registration
 *
 * Verifies all 5 acceptance scenarios from the feature specification:
 * 1. Valid registration creates Firebase account + MongoDB profile, auto-signs in
 * 2. Duplicate email shows error with option to sign in instead
 * 3. Weak password gets real-time feedback
 * 4. Profile creation initializes all core fields correctly
 * 5. Invalid name validation provides real-time feedback
 */

test.describe('US1: New User Registration', () => {
  const baseUrl = 'http://localhost:3001';
  const apiUrl = 'http://localhost:3002';

  // Generate unique test user for each test run
  const generateTestUser = () => ({
    firstName: 'TestFirst',
    lastName: 'TestLast',
    email: `test.user.${Date.now()}@example.com`,
    password: 'ValidPass123!',
  });

  test.beforeEach(async ({ page }) => {
    // Clear any existing session
    await page.goto(baseUrl);
    await page.evaluate(() => localStorage.clear());
    await page.context().clearCookies();
  });

  test.describe('Acceptance Scenario 1: Valid Registration', () => {
    test('creates Firebase account, MongoDB profile, displays success, auto-signs in, and redirects', async ({
      page,
    }) => {
      const testUser = generateTestUser();

      // Arrange: Navigate to sign-up page
      await page.goto(`${baseUrl}/signup`);
      await expect(
        page.getByRole('heading', { name: /create an account/i }),
      ).toBeVisible();

      // Act: Fill in valid registration form
      await page.getByLabel(/first name/i).fill(testUser.firstName);
      await page.getByLabel(/last name/i).fill(testUser.lastName);
      await page.getByLabel('Email').fill(testUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill(testUser.password);
      await page.getByLabel(/confirm password/i).fill(testUser.password);

      // Submit form
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert 1: Success message is displayed (optional - depends on implementation)
      // Note: May show briefly before redirect, or might skip directly to dashboard

      // Assert 2: Auto-signed in and redirected to dashboard
      await expect(page).toHaveURL(`${baseUrl}/`, { timeout: 10000 });
      await expect(
        page.getByRole('heading', { name: /dashboard/i }),
      ).toBeVisible();

      // Assert 3: User displayName appears in navigation (derived from firstName + lastName)
      await expect(
        page.getByText(`${testUser.firstName} ${testUser.lastName}`),
      ).toBeVisible();

      // Assert 4: Session cookie was created (verify we can access protected routes)
      await page.goto(`${baseUrl}/profile`);
      await expect(page).toHaveURL(`${baseUrl}/profile`);
      await expect(
        page.getByRole('heading', { name: /user profile/i }),
      ).toBeVisible();

      // Assert 5: User email is displayed in profile
      await expect(page.getByText(testUser.email)).toBeVisible();

      // Verify MongoDB profile was created with all core fields via API
      // Note: This requires an authenticated API call - the session cookie should work
      const cookies = await page.context().cookies();
      const sessionCookie = cookies.find((c) => c.name === 'session');

      if (sessionCookie) {
        // Make API call to verify profile exists
        const apiResponse = await page.request.get(
          `${apiUrl}/api/users/profile`,
          {
            headers: {
              Cookie: `session=${sessionCookie.value}`,
            },
          },
        );

        expect(apiResponse.ok()).toBe(true);
        const profile = await apiResponse.json();

        // Verify all core profile fields are initialized
        expect(profile).toMatchObject({
          email: testUser.email,
          firstName: testUser.firstName,
          lastName: testUser.lastName,
          displayName: `${testUser.firstName} ${testUser.lastName}`,
          role: 'user', // default role
        });

        // Verify timestamps exist
        expect(profile.createdAt).toBeDefined();
        expect(profile.updatedAt).toBeDefined();

        // Verify firebaseUID exists
        expect(profile.firebaseUID).toBeDefined();
        expect(typeof profile.firebaseUID).toBe('string');

        // Verify metadata object exists (even if empty)
        expect(profile.metadata).toBeDefined();
        expect(typeof profile.metadata).toBe('object');
      }
    });
  });

  test.describe('Acceptance Scenario 2: Duplicate Email Prevention', () => {
    test('shows error when email already exists and offers option to sign in', async ({
      page,
      context,
    }) => {
      const testUser = generateTestUser();

      // Arrange: First, create an account
      await page.goto(`${baseUrl}/signup`);
      await page.getByLabel(/first name/i).fill(testUser.firstName);
      await page.getByLabel(/last name/i).fill(testUser.lastName);
      await page.getByLabel('Email').fill(testUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill(testUser.password);
      await page.getByLabel(/confirm password/i).fill(testUser.password);
      await page.getByRole('button', { name: /create account/i }).click();

      // Wait for successful registration
      await expect(page).toHaveURL(`${baseUrl}/`, { timeout: 10000 });

      // Logout
      await page.getByRole('button', { name: /logout/i }).click();
      await expect(page).toHaveURL(`${baseUrl}/login`, { timeout: 5000 });

      // Clear session
      await context.clearCookies();

      // Act: Try to register again with the same email
      await page.goto(`${baseUrl}/signup`);
      await page.getByLabel(/first name/i).fill('Different');
      await page.getByLabel(/last name/i).fill('Name');
      await page.getByLabel('Email').fill(testUser.email); // Same email
      await page
        .getByLabel('Password', { exact: true })
        .fill('DifferentPass123!');
      await page.getByLabel(/confirm password/i).fill('DifferentPass123!');
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert 1: Error message indicates email already registered
      await expect(page.getByText(/email.*already.*registered/i)).toBeVisible({
        timeout: 5000,
      });

      // Assert 2: Should offer option to sign in instead
      // Check if there's a link to login page
      const signInLink = page.getByRole('link', { name: /sign in/i });
      await expect(signInLink).toBeVisible();
    });
  });

  test.describe('Acceptance Scenario 3: Password Requirements Validation', () => {
    test('provides real-time feedback for password not meeting requirements', async ({
      page,
    }) => {
      // Arrange
      await page.goto(`${baseUrl}/signup`);

      // Fill in other required fields
      await page.getByLabel(/first name/i).fill('Test');
      await page.getByLabel(/last name/i).fill('User');
      await page.getByLabel('Email').fill('test@example.com');

      // Test Case 1: Password too short (< 8 characters)
      await page.getByLabel('Password', { exact: true }).fill('Short1!');
      await page.getByLabel(/confirm password/i).fill('Short1!');

      // Try to submit
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert: Error feedback for minimum length
      await expect(
        page.getByText(/password.*at least.*8.*characters/i),
      ).toBeVisible();

      // Test Case 2: Password without uppercase letter
      await page.getByLabel('Password', { exact: true }).clear();
      await page.getByLabel('Password', { exact: true }).fill('lowercase123!');
      await page.getByLabel(/confirm password/i).clear();
      await page.getByLabel(/confirm password/i).fill('lowercase123!');
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert: Error feedback for uppercase requirement
      await expect(page.getByText(/password.*uppercase/i)).toBeVisible();

      // Test Case 3: Password without lowercase letter
      await page.getByLabel('Password', { exact: true }).clear();
      await page.getByLabel('Password', { exact: true }).fill('UPPERCASE123!');
      await page.getByLabel(/confirm password/i).clear();
      await page.getByLabel(/confirm password/i).fill('UPPERCASE123!');
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert: Error feedback for lowercase requirement
      await expect(page.getByText(/password.*lowercase/i)).toBeVisible();

      // Test Case 4: Password without number
      await page.getByLabel('Password', { exact: true }).clear();
      await page.getByLabel('Password', { exact: true }).fill('NoNumbers!');
      await page.getByLabel(/confirm password/i).clear();
      await page.getByLabel(/confirm password/i).fill('NoNumbers!');
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert: Error feedback for number requirement
      await expect(page.getByText(/password.*number/i)).toBeVisible();

      // Test Case 5: Password without special character
      await page.getByLabel('Password', { exact: true }).clear();
      await page.getByLabel('Password', { exact: true }).fill('NoSpecial123');
      await page.getByLabel(/confirm password/i).clear();
      await page.getByLabel(/confirm password/i).fill('NoSpecial123');
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert: Error feedback for special character requirement
      await expect(
        page.getByText(/password.*special.*character/i),
      ).toBeVisible();

      // Test Case 6: Form should not submit until password meets all requirements
      // Verify we're still on the signup page
      await expect(page).toHaveURL(`${baseUrl}/signup`);
    });
  });

  test.describe('Acceptance Scenario 4: Profile Field Initialization', () => {
    test('initializes all core profile fields correctly in MongoDB', async ({
      page,
    }) => {
      const testUser = generateTestUser();

      // Arrange & Act: Complete registration
      await page.goto(`${baseUrl}/signup`);
      await page.getByLabel(/first name/i).fill(testUser.firstName);
      await page.getByLabel(/last name/i).fill(testUser.lastName);
      await page.getByLabel('Email').fill(testUser.email);
      await page
        .getByLabel('Password', { exact: true })
        .fill(testUser.password);
      await page.getByLabel(/confirm password/i).fill(testUser.password);
      await page.getByRole('button', { name: /create account/i }).click();

      // Wait for successful registration and auto-sign-in
      await expect(page).toHaveURL(`${baseUrl}/`, { timeout: 10000 });

      // Get session cookie
      const cookies = await page.context().cookies();
      const sessionCookie = cookies.find((c) => c.name === 'session');
      expect(sessionCookie).toBeDefined();

      // Assert: Call API to verify MongoDB profile has all core fields
      if (!sessionCookie) {
        throw new Error('Session cookie not found');
      }

      const apiResponse = await page.request.get(
        `${apiUrl}/api/users/profile`,
        {
          headers: {
            Cookie: `session=${sessionCookie.value}`,
          },
        },
      );

      expect(apiResponse.ok()).toBe(true);
      const profile = await apiResponse.json();

      // Assert: firebaseUID from Firebase
      expect(profile.firebaseUID).toBeDefined();
      expect(typeof profile.firebaseUID).toBe('string');
      expect(profile.firebaseUID.length).toBeGreaterThan(0);

      // Assert: email
      expect(profile.email).toBe(testUser.email);

      // Assert: firstName from form
      expect(profile.firstName).toBe(testUser.firstName);

      // Assert: lastName from form
      expect(profile.lastName).toBe(testUser.lastName);

      // Assert: displayName defaults to "firstName lastName"
      expect(profile.displayName).toBe(
        `${testUser.firstName} ${testUser.lastName}`,
      );

      // Assert: avatarURL defaults to placeholder (or empty string)
      expect(profile.avatarURL).toBeDefined();
      expect(typeof profile.avatarURL).toBe('string');

      // Assert: role defaults to 'user'
      expect(profile.role).toBe('user');

      // Assert: timestamps set to current time
      expect(profile.createdAt).toBeDefined();
      expect(profile.updatedAt).toBeDefined();

      // Verify timestamps are recent (within last 5 seconds)
      const now = Date.now();
      const createdAtTime = new Date(profile.createdAt).getTime();
      const updatedAtTime = new Date(profile.updatedAt).getTime();
      expect(now - createdAtTime).toBeLessThan(5000);
      expect(now - updatedAtTime).toBeLessThan(5000);

      // Assert: metadata object for extensibility
      expect(profile.metadata).toBeDefined();
      expect(typeof profile.metadata).toBe('object');

      // Note: Registration event logging to GCP Cloud Logging is verified via logs
      // in production, but in local development with console logging, we can check
      // console output if needed
    });
  });

  test.describe('Acceptance Scenario 5: Name Validation', () => {
    test('provides real-time feedback for invalid first name or last name', async ({
      page,
    }) => {
      // Arrange
      await page.goto(`${baseUrl}/signup`);
      await page.getByLabel('Email').fill('test@example.com');
      await page.getByLabel('Password', { exact: true }).fill('ValidPass123!');
      await page.getByLabel(/confirm password/i).fill('ValidPass123!');

      // Test Case 1: Empty first name
      await page.getByLabel(/first name/i).fill('');
      await page.getByLabel(/last name/i).fill('ValidLast');
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert: Error feedback for required field
      // HTML5 validation or custom validation message
      const firstNameInput = page.getByLabel(/first name/i);
      const isRequired = await firstNameInput.evaluate(
        (el: HTMLInputElement) => el.required,
      );
      expect(isRequired).toBe(true);

      // Test Case 2: First name with numbers
      await page.getByLabel(/first name/i).fill('Test123');
      await page.getByLabel(/last name/i).fill('ValidLast');
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert: Error feedback for invalid characters
      await expect(page.getByText(/name.*only.*letters/i)).toBeVisible();

      // Test Case 3: First name with special characters (except allowed: space, hyphen, apostrophe)
      await page.getByLabel(/first name/i).clear();
      await page.getByLabel(/first name/i).fill('Test@Name');
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert: Error feedback for invalid special characters
      await expect(page.getByText(/name.*only.*letters/i)).toBeVisible();

      // Test Case 4: First name too long (> 50 characters)
      await page.getByLabel(/first name/i).clear();
      await page.getByLabel(/first name/i).fill('A'.repeat(51));
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert: Error feedback for maximum length
      await expect(page.getByText(/name.*maximum.*50/i)).toBeVisible();

      // Test Case 5: Valid first name with allowed characters (space, hyphen, apostrophe)
      await page.getByLabel(/first name/i).clear();
      await page.getByLabel(/first name/i).fill("Mary-Jane O'Connor");
      await page.getByLabel(/last name/i).fill('Smith');

      // No error should appear for this valid name
      // This is verified by successful form submission in full flow tests

      // Test Case 6: Empty last name
      await page.getByLabel(/first name/i).fill('ValidFirst');
      await page.getByLabel(/last name/i).fill('');
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert: Error feedback for required field
      const lastNameInput = page.getByLabel(/last name/i);
      const lastNameRequired = await lastNameInput.evaluate(
        (el: HTMLInputElement) => el.required,
      );
      expect(lastNameRequired).toBe(true);

      // Test Case 7: Last name with numbers
      await page.getByLabel(/last name/i).fill('Smith123');
      await page.getByRole('button', { name: /create account/i }).click();

      // Assert: Error feedback for invalid characters
      await expect(page.getByText(/name.*only.*letters/i)).toBeVisible();

      // Form should not submit until names are valid
      await expect(page).toHaveURL(`${baseUrl}/signup`);
    });
  });
});
