/**
 * Page Object Model for Login Page
 *
 * Encapsulates all interactions with the user login page.
 * Following mandatory Page Object Model pattern for E2E tests.
 */

import { Page, Locator, expect } from '@playwright/test';

export interface LoginCredentials {
  email: string;
  password: string;
}

export class LoginPageModel {
  readonly page: Page;
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly signUpLink: Locator;
  readonly forgotPasswordLink: Locator;

  constructor(
    page: Page,
    private readonly baseUrl: string,
  ) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: /welcome back/i });
    this.emailInput = page.getByLabel(/email/i);
    this.passwordInput = page.getByLabel(/password/i);
    this.submitButton = page.getByRole('button', { name: /sign in|log in/i });
    // Use specific ID to avoid ambiguity with Next.js route announcer
    this.errorMessage = page.locator('#login-error');
    this.signUpLink = page.getByRole('link', {
      name: /sign up|create account/i,
    });
    this.forgotPasswordLink = page.getByRole('link', {
      name: /forgot password/i,
    });
  }

  async goto() {
    await this.page.goto(`${this.baseUrl}/login`);
    await expect(this.heading).toBeVisible();
  }

  async fillCredentials(credentials: LoginCredentials) {
    await this.emailInput.fill(credentials.email);
    await this.passwordInput.fill(credentials.password);
  }

  async submit() {
    await this.submitButton.click();
  }

  async login(credentials: LoginCredentials) {
    await this.fillCredentials(credentials);
    // Submit form and wait for navigation or page load
    // Some authentication flows may not trigger a navigation event
    const navigationPromise = this.page
      .waitForNavigation({ timeout: 5000 })
      .catch(() => {
        // Navigation might not occur, that's ok
      });
    await this.submit();
    // Wait for either navigation or page to finish loading
    await Promise.race([
      navigationPromise,
      this.page.waitForLoadState('networkidle'),
    ]);
  }

  async expectError(message?: string) {
    await expect(this.errorMessage).toBeVisible();
    if (message) {
      await expect(this.errorMessage).toContainText(message);
    }
  }

  async expectInvalidCredentialsError() {
    await expect(
      this.page.getByText(
        /invalid credentials|incorrect|authentication failed/i,
      ),
    ).toBeVisible();
  }

  async clickSignUpLink() {
    await this.signUpLink.click();
  }

  async clickForgotPasswordLink() {
    await this.forgotPasswordLink.click();
  }
}
