/**
 * E2E Test Suite: User Registration (US1)
 *
 * Tests new user registration functionality using the SignUpPageModel.
 * These tests CREATE new users (unique per test) rather than using seeded users.
 *
 * Uses mandatory Page Object Model pattern for all page interactions.
 */

import { test, expect } from '@playwright/test';
import { SignUpPageModel } from '../page-models/sign-up-page-model';
import { generateTestUser } from '../helpers';
import { getConfig } from '@my-workspace/config';

const config = getConfig();
const ADMIN_URL = config.urls.admin;

test.describe('User Registration (US1)', () => {
  test.beforeEach(async ({ page, context }) => {
    // Clear cookies and localStorage before each test for isolation
    await context.clearCookies();
    await page.goto(ADMIN_URL);
    await page.evaluate(() => localStorage.clear());
  });

  test.describe('Navigation', () => {
    test('navigates directly to signup page', async ({ page }) => {
      // Act: Navigate directly to signup page
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);
      await signUpPage.goto();

      // Assert: Should be on signup page with form visible
      await expect(page).toHaveURL(`${ADMIN_URL}/signup`);
      await expect(signUpPage.heading).toBeVisible();
      await expect(signUpPage.emailInput).toBeVisible();
    });
  });

  test.describe('Form Validation', () => {
    test('validates email format with HTML5 validation', async ({ page }) => {
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);
      await signUpPage.goto();

      // Fill form with invalid email
      await signUpPage.fillForm({
        firstName: 'Test',
        lastName: 'User',
        email: 'invalid-email',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });

      // Check HTML5 validation prevents submission
      const validationMessage = await signUpPage.emailInput.evaluate(
        (el: HTMLInputElement) => el.validationMessage,
      );
      expect(validationMessage).toBeTruthy();
    });

    test('validates password complexity (FR-004)', async ({ page }) => {
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);
      await signUpPage.goto();

      // Fill form with weak password
      await signUpPage.fillForm({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        password: 'weak',
        confirmPassword: 'weak',
      });
      await signUpPage.submit();

      // Assert: Error message for password requirements
      await expect(
        page.getByText(/password.*8.*characters|fewer than 8/i),
      ).toBeVisible();
    });

    test('validates password confirmation match', async ({ page }) => {
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);
      await signUpPage.goto();

      // Fill form with mismatched passwords
      await signUpPage.fillForm({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        password: 'Password123!',
        confirmPassword: 'Different123!',
      });
      await signUpPage.submit();

      // Assert: Error message for password mismatch
      await expect(page.getByText(/passwords do not match/i)).toBeVisible();
    });

    test('validates all required fields', async ({ page }) => {
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);
      await signUpPage.goto();

      // Try to submit without filling fields
      await signUpPage.submit();

      // Assert: HTML5 required validation should prevent submission
      const isRequired = await signUpPage.firstNameInput.evaluate(
        (el: HTMLInputElement) => el.required,
      );
      expect(isRequired).toBe(true);
    });
  });

  test.describe('Successful Registration', () => {
    test('creates account and redirects to profile page', async ({ page }) => {
      const testUser = generateTestUser('signup');
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);

      await signUpPage.goto();
      await signUpPage.signUp(testUser);

      // Assert: Should redirect to profile page (not dashboard)
      await expect(page).toHaveURL(`${ADMIN_URL}/profile`, { timeout: 10000 });
      await expect(
        page.getByRole('heading', { name: /user profile/i }),
      ).toBeVisible();
    });
  });

  test.describe('Error Handling', () => {
    test('prevents duplicate email registration', async ({ page, context }) => {
      const testUser = generateTestUser('duplicate');
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);

      // First registration
      await signUpPage.goto();
      await signUpPage.signUp(testUser);
      await expect(page).toHaveURL(`${ADMIN_URL}/profile`, { timeout: 10000 });

      // Logout
      await page.getByRole('button', { name: /logout/i }).click();
      await expect(page).toHaveURL(`${ADMIN_URL}/login`, { timeout: 5000 });

      // Clear cookies for fresh session
      await context.clearCookies();

      // Try to register again with same email
      await signUpPage.goto();
      await signUpPage.fillForm({
        firstName: 'Different',
        lastName: 'Name',
        email: testUser.email,
        password: 'DifferentPass123!',
        confirmPassword: 'DifferentPass123!',
      });
      await signUpPage.submit();

      // Assert: Error message for duplicate email
      await expect(
        page.getByText(/email.*already|account.*exists/i),
      ).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Navigation Links', () => {
    test('sign in link navigates to login page', async ({ page }) => {
      const signUpPage = new SignUpPageModel(page, ADMIN_URL);
      await signUpPage.goto();

      await signUpPage.clickSignInLink();

      await expect(page).toHaveURL(`${ADMIN_URL}/login`);
    });
  });
});
