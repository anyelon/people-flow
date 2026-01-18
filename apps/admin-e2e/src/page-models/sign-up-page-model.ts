/**
 * Page Object Model for Sign-Up Page
 *
 * Encapsulates all interactions with the user registration page.
 * Following mandatory Page Object Model pattern for E2E tests.
 */

import { Page, Locator, expect } from '@playwright/test';

export interface SignUpFormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword?: string;
}

export class SignUpPageModel {
  readonly page: Page;
  readonly heading: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly confirmPasswordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly successMessage: Locator;
  readonly signInLink: Locator;

  constructor(
    page: Page,
    private readonly baseUrl: string,
  ) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: /create an account/i });
    this.firstNameInput = page.getByLabel(/first name/i);
    this.lastNameInput = page.getByLabel(/last name/i);
    this.emailInput = page.getByLabel('Email');
    this.passwordInput = page.getByLabel('Password', { exact: true });
    this.confirmPasswordInput = page.getByLabel(/confirm password/i);
    this.submitButton = page.getByRole('button', { name: /create account/i });
    this.errorMessage = page.getByRole('alert');
    this.successMessage = page.getByText(/success|registered|created/i);
    this.signInLink = page.getByRole('link', { name: /sign in/i });
  }

  async goto() {
    await this.page.goto(`${this.baseUrl}/signup`);
    await expect(this.heading).toBeVisible();
  }

  async fillForm(data: SignUpFormData) {
    await this.firstNameInput.fill(data.firstName);
    await this.lastNameInput.fill(data.lastName);
    await this.emailInput.fill(data.email);
    await this.passwordInput.fill(data.password);
    await this.confirmPasswordInput.fill(data.confirmPassword || data.password);
  }

  async submit() {
    await this.submitButton.click();
  }

  async signUp(data: SignUpFormData) {
    await this.fillForm(data);
    await this.submit();
  }

  async expectError(message?: string) {
    await expect(this.errorMessage).toBeVisible();
    if (message) {
      await expect(this.errorMessage).toContainText(message);
    }
  }

  async expectSuccess() {
    await expect(this.successMessage).toBeVisible();
  }

  async expectPasswordValidationError() {
    // Password validation should show inline feedback
    await expect(
      this.page.getByText(/password must|weak password|invalid password/i),
    ).toBeVisible();
  }

  async expectNameValidationError() {
    // Name validation should show inline feedback
    await expect(
      this.page.getByText(/invalid name|name must|alphabetic/i),
    ).toBeVisible();
  }

  async expectDuplicateEmailError() {
    await expect(
      this.page.getByText(/already registered|email already exists/i),
    ).toBeVisible();
  }

  async clickSignInLink() {
    await this.signInLink.click();
  }
}
