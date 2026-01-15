import { test, expect } from '@playwright/test';

test.describe('Login Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('should display login form', async ({ page }) => {
    await expect(page.locator('text=Welcome back')).toBeVisible();
    await expect(page.locator('label:has-text("Email")')).toBeVisible();
    await expect(page.locator('label:has-text("Password")')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should show validation error for empty email', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');

    // Click and blur email field without entering value
    await emailInput.click();
    await passwordInput.click();

    // Submit form
    await page.click('button[type="submit"]');

    // Should show email required error
    await expect(page.locator('text=Email is required')).toBeVisible();
  });

  test('should show validation error for invalid email format', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');

    // Enter invalid email
    await emailInput.fill('invalid-email');
    await passwordInput.click(); // Blur email field

    // Should show format error
    await expect(page.locator('text=Email format is invalid')).toBeVisible();
  });

  test('should show validation error for empty password', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');

    // Enter valid email but leave password empty
    await emailInput.fill('test@example.com');
    await passwordInput.click();
    await emailInput.click(); // Blur password field

    // Submit form
    await page.click('button[type="submit"]');

    // Should show password required error
    await expect(page.locator('text=Password is required')).toBeVisible();
  });

  test('should show validation error for short password', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]');
    const emailInput = page.locator('input[type="email"]');

    // Enter short password
    await passwordInput.fill('short');
    await emailInput.click(); // Blur password field

    // Should show length error
    await expect(page.locator('text=Password must be at least 8 characters')).toBeVisible();
  });

  test('should show validation error for password without uppercase', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]');
    const emailInput = page.locator('input[type="email"]');

    // Enter password without uppercase
    await passwordInput.fill('password123!');
    await emailInput.click(); // Blur password field

    // Should show uppercase error
    await expect(page.locator('text=Password must contain at least one uppercase letter')).toBeVisible();
  });

  test('should show validation error for password without lowercase', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]');
    const emailInput = page.locator('input[type="email"]');

    // Enter password without lowercase
    await passwordInput.fill('PASSWORD123!');
    await emailInput.click(); // Blur password field

    // Should show lowercase error
    await expect(page.locator('text=Password must contain at least one lowercase letter')).toBeVisible();
  });

  test('should show validation error for password without number', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]');
    const emailInput = page.locator('input[type="email"]');

    // Enter password without number
    await passwordInput.fill('Password!');
    await emailInput.click(); // Blur password field

    // Should show number error
    await expect(page.locator('text=Password must contain at least one number')).toBeVisible();
  });

  test('should show validation error for password without special character', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]');
    const emailInput = page.locator('input[type="email"]');

    // Enter password without special character
    await passwordInput.fill('Password123');
    await emailInput.click(); // Blur password field

    // Should show special character error
    await expect(page.locator('text=Password must contain at least one special character')).toBeVisible();
  });

  test('should submit form with valid credentials and show error', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    const submitButton = page.locator('button[type="submit"]');

    // Enter valid credentials
    await emailInput.fill('test@example.com');
    await passwordInput.fill('Password123!');

    // Submit form
    await submitButton.click();

    // Should show submitting state
    await expect(submitButton).toHaveText('Signing in...');
    await expect(submitButton).toBeDisabled();

    // Wait for simulated API call (1 second)
    await page.waitForTimeout(1500);

    // Should show error message (simulated failure)
    await expect(page.locator('text=Invalid credentials')).toBeVisible();

    // Button should be enabled again
    await expect(submitButton).toBeEnabled();
  });

  test('should have link to signup page', async ({ page }) => {
    const signupLink = page.locator('text=Sign up');
    await expect(signupLink).toBeVisible();
    await signupLink.click();
    await expect(page).toHaveURL('/signup');
  });

  test('should have link to forgot password', async ({ page }) => {
    await expect(page.locator('text=Forgot password?')).toBeVisible();
  });

  test('should have link to home page via logo', async ({ page }) => {
    const logo = page.locator('a:has-text("PeopleFlow")').first();
    await expect(logo).toBeVisible();
    await logo.click();
    await expect(page).toHaveURL('/');
  });

  test('should be responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.locator('text=Welcome back')).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });
});
