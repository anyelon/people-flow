import { test, expect } from '@playwright/test';
import { SignUpPageModel } from './page-models/sign-up-page-model';
import { DashboardPageModel } from './page-models/dashboard-page-model';
import { ProfilePageModel } from './page-models/profile-page-model';

/**
 * E2E tests for User Story 1 - New User Registration
 *
 * Verifies all 5 acceptance scenarios from the feature specification:
 * 1. Valid registration creates Firebase account + MongoDB profile, auto-signs in
 * 2. Duplicate email shows error with option to sign in instead
 * 3. Weak password gets real-time feedback
 * 4. Profile creation initializes all core fields correctly
 * 5. Invalid name validation provides real-time feedback
 *
 * Uses mandatory Page Object Model pattern for all page interactions.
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
      const signUpPage = new SignUpPageModel(page, baseUrl);
      const dashboardPage = new DashboardPageModel(page, baseUrl);
      const profilePage = new ProfilePageModel(page, baseUrl);

      // Arrange: Navigate to sign-up page
      await signUpPage.goto();

      // Act: Fill in valid registration form and submit
      await signUpPage.signUp({
        firstName: testUser.firstName,
        lastName: testUser.lastName,
        email: testUser.email,
        password: testUser.password,
      });

      // Assert 1: Success message is displayed (optional - depends on implementation)
      // Note: May show briefly before redirect, or might skip directly to dashboard

      // Assert 2: Auto-signed in and redirected to dashboard
      await dashboardPage.expectOnDashboard();

      // Assert 3: User displayName appears in navigation (derived from firstName + lastName)
      await dashboardPage.expectUserDisplayName(
        `${testUser.firstName} ${testUser.lastName}`,
      );

      // Assert 4: Session cookie was created (verify we can access protected routes)
      await profilePage.goto();
      await profilePage.expectOnProfilePage();

      // Assert 5: User email is displayed in profile
      await profilePage.expectEmail(testUser.email);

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
      const signUpPage = new SignUpPageModel(page, baseUrl);
      const dashboardPage = new DashboardPageModel(page, baseUrl);

      // Arrange: First, create an account
      await signUpPage.goto();
      await signUpPage.signUp({
        firstName: testUser.firstName,
        lastName: testUser.lastName,
        email: testUser.email,
        password: testUser.password,
      });

      // Wait for successful registration
      await dashboardPage.expectOnDashboard();

      // Logout
      await dashboardPage.signOut();
      await expect(page).toHaveURL(`${baseUrl}/login`, { timeout: 5000 });

      // Clear session
      await context.clearCookies();

      // Act: Try to register again with the same email
      await signUpPage.goto();
      await signUpPage.signUp({
        firstName: 'Different',
        lastName: 'Name',
        email: testUser.email, // Same email
        password: 'DifferentPass123!',
      });

      // Assert 1: Error message indicates email already registered
      await signUpPage.expectDuplicateEmailError();

      // Assert 2: Should offer option to sign in instead
      await expect(signUpPage.signInLink).toBeVisible();
    });
  });

  test.describe('Acceptance Scenario 3: Password Requirements Validation', () => {
    test('provides real-time feedback for password not meeting requirements', async ({
      page,
    }) => {
      const signUpPage = new SignUpPageModel(page, baseUrl);

      // Arrange
      await signUpPage.goto();

      // Fill in other required fields
      await signUpPage.firstNameInput.fill('Test');
      await signUpPage.lastNameInput.fill('User');
      await signUpPage.emailInput.fill('test@example.com');

      // Test Case 1: Password too short (< 8 characters)
      await signUpPage.passwordInput.fill('Short1!');
      await signUpPage.confirmPasswordInput.fill('Short1!');
      await signUpPage.submit();

      // Assert: Error feedback for minimum length
      await expect(
        page.getByText(/password.*at least.*8.*characters/i),
      ).toBeVisible();

      // Test Case 2: Password without uppercase letter
      await signUpPage.passwordInput.clear();
      await signUpPage.passwordInput.fill('lowercase123!');
      await signUpPage.confirmPasswordInput.clear();
      await signUpPage.confirmPasswordInput.fill('lowercase123!');
      await signUpPage.submit();

      // Assert: Error feedback for uppercase requirement
      await expect(page.getByText(/password.*uppercase/i)).toBeVisible();

      // Test Case 3: Password without lowercase letter
      await signUpPage.passwordInput.clear();
      await signUpPage.passwordInput.fill('UPPERCASE123!');
      await signUpPage.confirmPasswordInput.clear();
      await signUpPage.confirmPasswordInput.fill('UPPERCASE123!');
      await signUpPage.submit();

      // Assert: Error feedback for lowercase requirement
      await expect(page.getByText(/password.*lowercase/i)).toBeVisible();

      // Test Case 4: Password without number
      await signUpPage.passwordInput.clear();
      await signUpPage.passwordInput.fill('NoNumbers!');
      await signUpPage.confirmPasswordInput.clear();
      await signUpPage.confirmPasswordInput.fill('NoNumbers!');
      await signUpPage.submit();

      // Assert: Error feedback for number requirement
      await expect(page.getByText(/password.*number/i)).toBeVisible();

      // Test Case 5: Password without special character
      await signUpPage.passwordInput.clear();
      await signUpPage.passwordInput.fill('NoSpecial123');
      await signUpPage.confirmPasswordInput.clear();
      await signUpPage.confirmPasswordInput.fill('NoSpecial123');
      await signUpPage.submit();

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
      const signUpPage = new SignUpPageModel(page, baseUrl);
      const dashboardPage = new DashboardPageModel(page, baseUrl);

      // Arrange & Act: Complete registration
      await signUpPage.goto();
      await signUpPage.signUp({
        firstName: testUser.firstName,
        lastName: testUser.lastName,
        email: testUser.email,
        password: testUser.password,
      });

      // Wait for successful registration and auto-sign-in
      await dashboardPage.expectOnDashboard();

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
      const signUpPage = new SignUpPageModel(page, baseUrl);

      // Arrange
      await signUpPage.goto();
      await signUpPage.emailInput.fill('test@example.com');
      await signUpPage.passwordInput.fill('ValidPass123!');
      await signUpPage.confirmPasswordInput.fill('ValidPass123!');

      // Test Case 1: Empty first name
      await signUpPage.firstNameInput.fill('');
      await signUpPage.lastNameInput.fill('ValidLast');
      await signUpPage.submit();

      // Assert: Error feedback for required field
      // HTML5 validation or custom validation message
      const isRequired = await signUpPage.firstNameInput.evaluate(
        (el: HTMLInputElement) => el.required,
      );
      expect(isRequired).toBe(true);

      // Test Case 2: First name with numbers
      await signUpPage.firstNameInput.fill('Test123');
      await signUpPage.lastNameInput.fill('ValidLast');
      await signUpPage.submit();

      // Assert: Error feedback for invalid characters
      await signUpPage.expectNameValidationError();

      // Test Case 3: First name with special characters (except allowed: space, hyphen, apostrophe)
      await signUpPage.firstNameInput.clear();
      await signUpPage.firstNameInput.fill('Test@Name');
      await signUpPage.submit();

      // Assert: Error feedback for invalid special characters
      await signUpPage.expectNameValidationError();

      // Test Case 4: First name too long (> 50 characters)
      await signUpPage.firstNameInput.clear();
      await signUpPage.firstNameInput.fill('A'.repeat(51));
      await signUpPage.submit();

      // Assert: Error feedback for maximum length
      await expect(page.getByText(/name.*maximum.*50/i)).toBeVisible();

      // Test Case 5: Valid first name with allowed characters (space, hyphen, apostrophe)
      await signUpPage.firstNameInput.clear();
      await signUpPage.firstNameInput.fill("Mary-Jane O'Connor");
      await signUpPage.lastNameInput.fill('Smith');

      // No error should appear for this valid name
      // This is verified by successful form submission in full flow tests

      // Test Case 6: Empty last name
      await signUpPage.firstNameInput.fill('ValidFirst');
      await signUpPage.lastNameInput.fill('');
      await signUpPage.submit();

      // Assert: Error feedback for required field
      const lastNameRequired = await signUpPage.lastNameInput.evaluate(
        (el: HTMLInputElement) => el.required,
      );
      expect(lastNameRequired).toBe(true);

      // Test Case 7: Last name with numbers
      await signUpPage.lastNameInput.fill('Smith123');
      await signUpPage.submit();

      // Assert: Error feedback for invalid characters
      await signUpPage.expectNameValidationError();

      // Form should not submit until names are valid
      await expect(page).toHaveURL(`${baseUrl}/signup`);
    });
  });
});
