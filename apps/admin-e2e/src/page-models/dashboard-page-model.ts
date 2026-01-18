import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Page Object Model for the Admin Dashboard page
 *
 * Encapsulates all dashboard page interactions and locators
 * for cleaner, more maintainable e2e tests.
 */
export class DashboardPageModel {
  readonly page: Page;
  readonly baseUrl: string;

  // Header elements
  readonly heading: Locator;
  readonly welcomeMessage: Locator;

  // Stat cards
  readonly totalEmployeesCard: Locator;
  readonly departmentsCard: Locator;
  readonly avgTenureCard: Locator;
  readonly turnoverRateCard: Locator;

  // Charts
  readonly employeeGrowthChart: Locator;
  readonly turnoverTrendChart: Locator;
  readonly departmentChart: Locator;
  readonly topPerformersTable: Locator;

  // Navigation
  readonly leftNav: Locator;
  readonly logoutButton: Locator;
  readonly profileLink: Locator;

  constructor(page: Page, baseUrl = 'http://localhost:3001') {
    this.page = page;
    this.baseUrl = baseUrl;

    // Header elements
    this.heading = page.getByRole('heading', { name: /dashboard/i });
    this.welcomeMessage = page.locator('text=Welcome back');

    // Stat cards
    this.totalEmployeesCard = page
      .locator('text=Total Employees')
      .locator('..');
    this.departmentsCard = page.locator('text=Departments').locator('..');
    this.avgTenureCard = page.locator('text=Avg Tenure').locator('..');
    this.turnoverRateCard = page.locator('text=Turnover Rate').locator('..');

    // Charts
    this.employeeGrowthChart = page
      .locator('text=Employee Growth Trend')
      .locator('..');
    this.turnoverTrendChart = page
      .locator('text=Turnover Rate Trend')
      .locator('..');
    this.departmentChart = page
      .locator('text=Employees by Department')
      .locator('..');
    this.topPerformersTable = page.locator('text=Top Performers').locator('..');

    // Navigation
    this.leftNav = page.locator('nav');
    this.logoutButton = page.getByRole('button', { name: /logout/i });
    this.profileLink = page.getByRole('link', { name: /profile|my account/i });
  }

  /**
   * Navigate to the dashboard page
   */
  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  /**
   * Assert the dashboard page is loaded correctly
   */
  async assertPageLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.welcomeMessage).toBeVisible();
  }

  /**
   * Assert all stat cards are visible
   */
  async assertStatCardsVisible(): Promise<void> {
    await expect(this.page.locator('text=Total Employees')).toBeVisible();
    await expect(this.page.locator('text=Departments')).toBeVisible();
    await expect(this.page.locator('text=Avg Tenure')).toBeVisible();
    await expect(this.page.locator('text=Turnover Rate')).toBeVisible();
  }

  /**
   * Assert all charts are visible
   */
  async assertChartsVisible(): Promise<void> {
    await expect(this.page.locator('text=Employee Growth Trend')).toBeVisible();
    await expect(this.page.locator('text=Turnover Rate Trend')).toBeVisible();
    await expect(
      this.page.locator('text=Employees by Department'),
    ).toBeVisible();
    await expect(this.page.locator('text=Top Performers')).toBeVisible();
  }

  /**
   * Get stat card value
   */
  async getStatValue(statName: string): Promise<string> {
    const card = this.page.locator(`text=${statName}`).locator('..');
    const valueLocator = card.locator('[data-testid="stat-value"]');

    // If data-testid not available, try to get value from sibling
    const hasTestId = await valueLocator.count();
    if (hasTestId > 0) {
      return (await valueLocator.textContent()) || '';
    }

    // Fallback: get text from the card
    return (await card.textContent()) || '';
  }

  /**
   * Navigate to profile page
   */
  async navigateToProfile(): Promise<void> {
    await this.profileLink.click();
    await expect(this.page).toHaveURL('/profile');
  }

  /**
   * Perform logout
   */
  async logout(): Promise<void> {
    await this.logoutButton.click();
    await expect(this.page).toHaveURL('/login');
  }

  /**
   * Assert user is authenticated (dashboard loads)
   */
  async assertAuthenticated(): Promise<void> {
    await this.assertPageLoaded();
    // Dashboard should be visible, not redirected to login
    await expect(this.page).not.toHaveURL('/login');
  }

  /**
   * Assert redirected to login (not authenticated)
   */
  async assertRedirectedToLogin(): Promise<void> {
    await expect(this.page).toHaveURL('/login', { timeout: 5000 });
  }

  /**
   * Wait for dashboard data to load
   */
  async waitForDataLoad(): Promise<void> {
    // Wait for stat cards to be visible
    await this.assertStatCardsVisible();
    // Wait for charts
    await this.assertChartsVisible();
  }

  /**
   * Check if left navigation is visible
   */
  async assertNavigationVisible(): Promise<void> {
    await expect(this.leftNav).toBeVisible();
  }

  /**
   * Navigate via left nav menu item
   */
  async navigateToMenuItem(menuItemText: string): Promise<void> {
    await this.leftNav.getByText(menuItemText).click();
  }

  // ============================================
  // Backward compatibility methods
  // ============================================

  /**
   * @deprecated Use assertAuthenticated() instead
   * Check that user is on dashboard page
   */
  async expectOnDashboard(): Promise<void> {
    await expect(this.page).toHaveURL(`${this.baseUrl}/`);
    await expect(this.heading).toBeVisible();
  }

  /**
   * @deprecated Use page.getByText() directly
   * Check that user display name appears on page
   */
  async expectUserDisplayName(name: string): Promise<void> {
    await expect(this.page.getByText(name)).toBeVisible();
  }

  /**
   * @deprecated Use logout() instead
   * Sign out the current user
   */
  async signOut(): Promise<void> {
    await this.logoutButton.click();
  }
}
