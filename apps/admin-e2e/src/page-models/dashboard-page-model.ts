/**
 * Page Object Model for Dashboard Page
 *
 * Encapsulates all interactions with the admin dashboard page.
 * Following mandatory Page Object Model pattern for E2E tests.
 */

import { Page, Locator, expect } from '@playwright/test';

export class DashboardPageModel {
  readonly page: Page;
  readonly heading: Locator;
  readonly userDisplayName: Locator;
  readonly navigationMenu: Locator;
  readonly profileLink: Locator;
  readonly signOutButton: Locator;

  constructor(
    page: Page,
    private readonly baseUrl: string,
  ) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: /dashboard/i });
    this.userDisplayName = page.locator('[data-testid="user-display-name"]');
    this.navigationMenu = page.locator('nav');
    this.profileLink = page.getByRole('link', { name: /profile|my account/i });
    this.signOutButton = page.getByRole('button', {
      name: /sign out|log out/i,
    });
  }

  async goto() {
    await this.page.goto(`${this.baseUrl}/`);
    await expect(this.heading).toBeVisible();
  }

  async expectToBeVisible() {
    await expect(this.heading).toBeVisible();
  }

  async expectUserDisplayName(name: string) {
    // Check if display name appears anywhere on the page
    await expect(this.page.getByText(name)).toBeVisible();
  }

  async expectOnDashboard() {
    await expect(this.page).toHaveURL(`${this.baseUrl}/`);
    await expect(this.heading).toBeVisible();
  }

  async goToProfile() {
    await this.profileLink.click();
  }

  async signOut() {
    await this.signOutButton.click();
  }
}
