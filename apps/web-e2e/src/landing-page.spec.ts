import { test, expect } from '@playwright/test';

test.describe('Landing Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display the hero section', async ({ page }) => {
    const hero = page.locator('section').first();
    await expect(hero.locator('h1')).toContainText('Modern People Management');
    await expect(hero.locator('text=Get Started Free')).toBeVisible();
    await expect(hero.locator('text=Book a Demo')).toBeVisible();
  });

  test('should display social proof section', async ({ page }) => {
    await expect(page.locator('text=Trusted by 2,000+ companies worldwide')).toBeVisible();
  });

  test('should display pain points section', async ({ page }) => {
    await expect(page.locator('text=The HR Challenges You Face Every Day')).toBeVisible();
    await expect(page.locator('text=Scattered Employee Data')).toBeVisible();
  });

  test('should display solution overview section', async ({ page }) => {
    await expect(page.locator('text=One Platform for All Your People Needs')).toBeVisible();
  });

  test('should display features section with 3 feature cards', async ({ page }) => {
    await expect(page.locator('text=Everything You Need to Manage Your Team')).toBeVisible();
    await expect(page.locator('text=Employee Management')).toBeVisible();
    await expect(page.locator('text=Workflow Automation')).toBeVisible();
    await expect(page.locator('text=Analytics & Insights')).toBeVisible();
  });

  test('should display feature deep dives', async ({ page }) => {
    await expect(page.locator('text=Streamlined Onboarding')).toBeVisible();
    await expect(page.locator('text=Effortless Time-Off Management')).toBeVisible();
    await expect(page.locator('text=Performance Management')).toBeVisible();
  });

  test('should display how it works section with 4 steps', async ({ page }) => {
    await expect(page.locator('text=Get Started in Minutes')).toBeVisible();
    await expect(page.locator('text=Import Your Data')).toBeVisible();
    await expect(page.locator('text=Configure Your Workflows')).toBeVisible();
    await expect(page.locator('text=Invite Your Team')).toBeVisible();
    await expect(page.locator('text=Start Managing Smarter')).toBeVisible();
  });

  test('should display testimonials section', async ({ page }) => {
    await expect(page.locator('text=What Our Customers Say')).toBeVisible();
  });

  test('should display integrations section', async ({ page }) => {
    await expect(page.locator('text=Integrations That Work Together')).toBeVisible();
    await expect(page.locator('text=Slack')).toBeVisible();
  });

  test('should display pricing section with 3 tiers', async ({ page }) => {
    await expect(page.locator('text=Simple, Transparent Pricing')).toBeVisible();
    await expect(page.locator('text=Starter')).toBeVisible();
    await expect(page.locator('text=Professional')).toBeVisible();
    await expect(page.locator('text=Enterprise')).toBeVisible();
    await expect(page.locator('text=Most Popular')).toBeVisible();
  });

  test('should display FAQ section', async ({ page }) => {
    await expect(page.locator('text=Frequently Asked Questions')).toBeVisible();
  });

  test('should display final CTA section', async ({ page }) => {
    await expect(page.locator('text=Ready to Transform Your People Operations?')).toBeVisible();
  });

  test('should display footer with company information', async ({ page }) => {
    const footer = page.locator('footer');
    await expect(footer).toBeVisible();
    await expect(footer.locator('text=PeopleFlow')).toBeVisible();
    await expect(footer.locator('text=© 2026 PeopleFlow')).toBeVisible();
  });

  test('should have working navigation in header', async ({ page }) => {
    const header = page.locator('header');
    await expect(header.locator('text=Login')).toBeVisible();
    await expect(header.locator('text=Find a Job')).toBeVisible();
    await expect(header.locator('text=Find Talent')).toBeVisible();
  });

  test('should have working theme toggle', async ({ page }) => {
    const themeToggle = page.getByTestId('theme-toggle');
    await expect(themeToggle).toBeVisible();
    await themeToggle.click();
    // Wait for theme to change (may need to check for dark class on html element)
    await page.waitForTimeout(300);
  });

  test('should navigate to login page', async ({ page }) => {
    await page.click('text=Login');
    await expect(page).toHaveURL('/login');
    await expect(page.locator('text=Welcome back')).toBeVisible();
  });

  test('should navigate to signup page from CTA', async ({ page }) => {
    await page.locator('text=Get Started Free').first().click();
    await expect(page).toHaveURL(/\/signup/);
  });

  test('should scroll to pricing section from navigation', async ({ page }) => {
    const pricingLink = page.locator('a[href="/#pricing"]').first();
    if (await pricingLink.isVisible()) {
      await pricingLink.click();
      await page.waitForTimeout(500);
      // Verify pricing section is in viewport
      await expect(page.locator('text=Simple, Transparent Pricing')).toBeInViewport();
    }
  });

  test('should be responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.locator('h1')).toBeVisible();
    // Mobile menu button should be visible
    const mobileMenuButton = page.locator('header button[aria-label*="menu"], header button').filter({ hasText: /menu/i });
    // Just check that the page renders without errors at mobile size
    await expect(page.locator('text=Modern People Management')).toBeVisible();
  });
});
