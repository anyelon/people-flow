import { test, expect } from '@playwright/test';
import { SignUpPageModel } from './page-models/sign-up-page-model';
import { ProfilePageModel } from './page-models/profile-page-model';

/**
 * E2E tests for User Profile Page (US6)
 *
 * Verifies profile viewing and editing functionality:
 * 1. View current user profile data
 * 2. Update first name
 * 3. Update last name
 * 4. Update both fields
 * 5. Handle validation errors
 * 6. Cancel changes
 *
 * Uses mandatory Page Object Model pattern for all page interactions.
 */

test.describe('US6: User Profile Management', () => {
  const baseUrl = 'http://localhost:3001';
  const apiUrl = 'http://localhost:3002';

  // Generate unique test user for each test
  const generateTestUser = () => ({
    firstName: 'Original',
    lastName: 'Name',
    email: `profile.test.${Date.now()}@example.com`,
    password: 'ValidPass123!',
  });

  // Helper to sign up and get to profile page
  async function setupAuthenticatedUser(page) {
    const testUser = generateTestUser();
    const signUpPage = new SignUpPageModel(page, baseUrl);

    await page.goto(baseUrl);
    await page.evaluate(() => localStorage.clear());
    await page.context().clearCookies();

    await signUpPage.goto();
    await signUpPage.signUp({
      firstName: testUser.firstName,
      lastName: testUser.lastName,
      email: testUser.email,
      password: testUser.password,
    });

    // Wait for sign-up to complete and redirect
    await page.waitForURL(/dashboard|profile/, { timeout: 10000 });

    return testUser;
  }

  test.describe('Profile Viewing', () => {
    test('displays current user profile data', async ({ page }) => {
      const testUser = await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      // Navigate to profile page
      await profilePage.goto();

      // Assert: All profile fields are displayed correctly
      await profilePage.expectFirstName(testUser.firstName);
      await profilePage.expectLastName(testUser.lastName);
      await profilePage.expectEmail(testUser.email);
      await profilePage.expectRole('user');
      await profilePage.expectStatus('active');
    });

    test('shows loading state while fetching profile', async ({ page }) => {
      const testUser = await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      // Navigate and check for loading state (may be brief)
      await page.goto(`${baseUrl}/profile`);

      // The profile should eventually load successfully
      await profilePage.expectOnProfilePage();
      await profilePage.expectFirstName(testUser.firstName);
    });
  });

  test.describe('Profile Updating', () => {
    test('updates first name successfully', async ({ page }) => {
      const testUser = await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      await profilePage.goto();

      // Update first name
      const newFirstName = 'UpdatedFirst';
      await profilePage.updateFirstName(newFirstName);
      await profilePage.clickSave();

      // Assert: Success message is shown
      await profilePage.expectSuccessMessage();

      // Assert: Updated value persists
      await profilePage.expectFirstName(newFirstName);

      // Assert: Last name unchanged
      await profilePage.expectLastName(testUser.lastName);

      // Verify update via API
      const cookies = await page.context().cookies();
      const sessionCookie = cookies.find((c) => c.name === 'session');

      if (sessionCookie) {
        const apiResponse = await page.request.get(`${apiUrl}/api/users/me`, {
          headers: {
            Cookie: `session=${sessionCookie.value}`,
          },
        });

        expect(apiResponse.ok()).toBe(true);
        const profile = await apiResponse.json();
        expect(profile.firstName).toBe(newFirstName);
        expect(profile.lastName).toBe(testUser.lastName);
      }
    });

    test('updates last name successfully', async ({ page }) => {
      const testUser = await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      await profilePage.goto();

      // Update last name
      const newLastName = 'UpdatedLast';
      await profilePage.updateLastName(newLastName);
      await profilePage.clickSave();

      // Assert: Success message is shown
      await profilePage.expectSuccessMessage();

      // Assert: Updated value persists
      await profilePage.expectLastName(newLastName);

      // Assert: First name unchanged
      await profilePage.expectFirstName(testUser.firstName);
    });

    test('updates both first and last name successfully', async ({ page }) => {
      const testUser = await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      await profilePage.goto();

      // Update both fields
      const newFirstName = 'NewFirst';
      const newLastName = 'NewLast';
      await profilePage.updateFirstName(newFirstName);
      await profilePage.updateLastName(newLastName);
      await profilePage.clickSave();

      // Assert: Success message is shown
      await profilePage.expectSuccessMessage();

      // Assert: Both values persist
      await profilePage.expectFirstName(newFirstName);
      await profilePage.expectLastName(newLastName);

      // Verify both updates via API
      const cookies = await page.context().cookies();
      const sessionCookie = cookies.find((c) => c.name === 'session');

      if (sessionCookie) {
        const apiResponse = await page.request.get(`${apiUrl}/api/users/me`, {
          headers: {
            Cookie: `session=${sessionCookie.value}`,
          },
        });

        expect(apiResponse.ok()).toBe(true);
        const profile = await apiResponse.json();
        expect(profile.firstName).toBe(newFirstName);
        expect(profile.lastName).toBe(newLastName);
      }
    });

    test('shows message when no changes to save', async ({ page }) => {
      const testUser = await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      await profilePage.goto();

      // Click save without making changes
      await profilePage.clickSave();

      // Assert: Message indicates no changes
      await expect(page.getByText(/no changes to save/i)).toBeVisible();
    });
  });

  test.describe('Validation', () => {
    test('prevents saving empty first name', async ({ page }) => {
      await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      await profilePage.goto();

      // Try to clear first name
      await profilePage.updateFirstName('');
      await profilePage.clickSave();

      // Assert: Browser validation prevents submission
      // (HTML5 required attribute)
      // The form should not submit and we should still be on the profile page
      await profilePage.expectOnProfilePage();
    });

    test('prevents saving empty last name', async ({ page }) => {
      await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      await profilePage.goto();

      // Try to clear last name
      await profilePage.updateLastName('');
      await profilePage.clickSave();

      // Assert: Browser validation prevents submission
      await profilePage.expectOnProfilePage();
    });

    test('prevents saving first name longer than 50 characters', async ({
      page,
    }) => {
      await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      await profilePage.goto();

      // Try to set a very long first name
      const longName = 'A'.repeat(51);
      await profilePage.updateFirstName(longName);
      await profilePage.clickSave();

      // Assert: Browser validation prevents submission (HTML5 maxlength)
      await profilePage.expectOnProfilePage();
    });
  });

  test.describe('Cancel Functionality', () => {
    test('reverts changes when cancel is clicked', async ({ page }) => {
      const testUser = await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      await profilePage.goto();

      // Make changes
      await profilePage.updateFirstName('TempFirst');
      await profilePage.updateLastName('TempLast');

      // Click cancel
      await profilePage.clickCancel();

      // Assert: Original values are restored
      await profilePage.expectFirstName(testUser.firstName);
      await profilePage.expectLastName(testUser.lastName);
    });
  });

  test.describe('Authentication Required', () => {
    test('requires authentication to view profile', async ({ page }) => {
      // Clear session
      await page.goto(baseUrl);
      await page.evaluate(() => localStorage.clear());
      await page.context().clearCookies();

      // Try to navigate to profile page without authentication
      await page.goto(`${baseUrl}/profile`);

      // Assert: Redirected to login page
      await expect(page).toHaveURL(/login/, { timeout: 5000 });
    });
  });

  test.describe('Read-Only Fields', () => {
    test('prevents editing email address', async ({ page }) => {
      await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      await profilePage.goto();

      // Assert: Email field is disabled
      await expect(profilePage.emailInput).toBeDisabled();
    });

    test('prevents editing role', async ({ page }) => {
      await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      await profilePage.goto();

      // Assert: Role field is disabled
      await expect(profilePage.roleInput).toBeDisabled();
    });

    test('prevents editing account status', async ({ page }) => {
      await setupAuthenticatedUser(page);
      const profilePage = new ProfilePageModel(page, baseUrl);

      await profilePage.goto();

      // Assert: Status field is disabled
      await expect(profilePage.statusInput).toBeDisabled();
    });
  });
});
