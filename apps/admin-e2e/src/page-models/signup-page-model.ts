/**
 * Page Object Model for Signup Page
 *
 * Encapsulates all interactions with the user signup page.
 * Following mandatory Page Object Model pattern for E2E tests.
 */

import { Page, Locator, expect } from '@playwright/test';

export interface SignupCredentials {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export class SignupPageModel {
  readonly page: Page;
  readonly heading: Locator;
  readonly fullNameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly confirmPasswordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly loginLink: Locator;

  constructor(
    page: Page,
    private readonly baseUrl: string,
  ) {
    this.page = page;
    this.heading = page.getByRole('heading', {
      name: /create account|sign up/i,
    });
    this.fullNameInput = page.getByLabel(/full name|name/i);
    this.emailInput = page.getByLabel(/email/i);
    this.passwordInput = page.getByLabel(/password/i);
    this.confirmPasswordInput = page.getByLabel(/confirm password/i);
    this.submitButton = page.getByRole('button', {
      name: /sign up|create account/i,
    });
    this.errorMessage = page.getByRole('alert');
    this.loginLink = page.getByRole('link', { name: /sign in|log in/i });
  }

  async goto() {
    await this.page.goto(`${this.baseUrl}/signup`);
    await expect(this.heading).toBeVisible();
  }

  async fillCredentials(credentials: SignupCredentials) {
    await this.fullNameInput.fill(credentials.fullName);
    await this.emailInput.fill(credentials.email);
    await this.passwordInput.fill(credentials.password);
    await this.confirmPasswordInput.fill(credentials.confirmPassword);
  }

  async submit() {
    await this.submitButton.click();
  }

  async signup(credentials: SignupCredentials) {
    await this.fillCredentials(credentials);
    await this.submit();
  }

  async expectError(message?: string) {
    await expect(this.errorMessage).toBeVisible();
    if (message) {
      await expect(this.errorMessage).toContainText(message);
    }
  }

  async clickLoginLink() {
    await this.loginLink.click();
  }
}
