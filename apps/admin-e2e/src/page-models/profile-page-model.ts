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
  readonly emailDisplay: Locator;
  readonly firstNameDisplay: Locator;
  readonly lastNameDisplay: Locator;
  readonly displayNameDisplay: Locator;
  readonly roleDisplay: Locator;
  readonly editButton: Locator;
  readonly saveButton: Locator;

  constructor(
    page: Page,
    private readonly baseUrl: string,
  ) {
    this.page = page;
    this.heading = page.getByRole('heading', {
      name: /user profile|my profile/i,
    });
    this.emailDisplay = page.locator('[data-testid="profile-email"]');
    this.firstNameDisplay = page.locator('[data-testid="profile-first-name"]');
    this.lastNameDisplay = page.locator('[data-testid="profile-last-name"]');
    this.displayNameDisplay = page.locator(
      '[data-testid="profile-display-name"]',
    );
    this.roleDisplay = page.locator('[data-testid="profile-role"]');
    this.editButton = page.getByRole('button', { name: /edit/i });
    this.saveButton = page.getByRole('button', { name: /save/i });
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

  async expectEmail(email: string) {
    // Email can be displayed in various ways, check for text content
    await expect(this.page.getByText(email)).toBeVisible();
  }

  async expectDisplayName(name: string) {
    await expect(this.page.getByText(name)).toBeVisible();
  }

  async expectRole(role: string) {
    await expect(this.page.getByText(new RegExp(role, 'i'))).toBeVisible();
  }

  async startEdit() {
    await this.editButton.click();
  }

  async save() {
    await this.saveButton.click();
  }
}
