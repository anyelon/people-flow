/**
 * Page Object Model for Profile Page
 *
 * Encapsulates all interactions with the user profile page.
 * Following mandatory Page Object Model pattern for E2E tests.
 */

import { Page, Locator, expect } from '@playwright/test';

export class ProfilePageModel {
  readonly page: Page;
  readonly heading: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly emailInput: Locator;
  readonly roleInput: Locator;
  readonly statusInput: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;

  constructor(
    page: Page,
    private readonly baseUrl: string,
  ) {
    this.page = page;
    this.heading = page.getByRole('heading', {
      name: /user profile/i,
      level: 1,
    });
    this.firstNameInput = page.getByLabel(/first name/i);
    this.lastNameInput = page.getByLabel(/last name/i);
    this.emailInput = page.getByLabel(/email/i);
    this.roleInput = page.getByLabel(/role/i);
    this.statusInput = page.getByLabel(/account status/i);
    this.saveButton = page.getByRole('button', { name: /save changes/i });
    this.cancelButton = page.getByRole('button', { name: /cancel/i });
  }

  async goto() {
    await this.page.goto(`${this.baseUrl}/profile`);
    await expect(this.heading).toBeVisible();
  }

  async expectToBeVisible() {
    await expect(this.heading).toBeVisible();
  }

  async expectOnProfilePage() {
    await expect(this.page).toHaveURL(`${this.baseUrl}/profile`);
    await expect(this.heading).toBeVisible();
  }

  async expectFirstName(firstName: string) {
    await expect(this.firstNameInput).toHaveValue(firstName);
  }

  async expectLastName(lastName: string) {
    await expect(this.lastNameInput).toHaveValue(lastName);
  }

  async expectEmail(email: string) {
    await expect(this.emailInput).toHaveValue(email);
  }

  async expectRole(role: string) {
    await expect(this.roleInput).toHaveValue(role);
  }

  async expectStatus(status: string) {
    await expect(this.statusInput).toHaveValue(status);
  }

  async updateFirstName(firstName: string) {
    await this.firstNameInput.clear();
    await this.firstNameInput.fill(firstName);
  }

  async updateLastName(lastName: string) {
    await this.lastNameInput.clear();
    await this.lastNameInput.fill(lastName);
  }

  async clickSave() {
    await this.saveButton.click();
  }

  async clickCancel() {
    await this.cancelButton.click();
  }

  async expectSuccessMessage() {
    await expect(
      this.page.getByText(/profile updated successfully/i),
    ).toBeVisible();
  }

  async expectErrorMessage(message?: string) {
    if (message) {
      await expect(this.page.getByText(new RegExp(message, 'i'))).toBeVisible();
    } else {
      // Just check for any error message
      await expect(
        this.page.locator('.border-destructive, .text-destructive'),
      ).toBeVisible();
    }
  }

  async expectLoadingState() {
    await expect(this.page.getByText(/loading/i)).toBeVisible();
  }
}
