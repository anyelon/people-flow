import { test, expect } from '@playwright/test';

test.describe('Signup Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/signup');
  });

  test('should display signup form', async ({ page }) => {
    await expect(page.locator('text=Create your account')).toBeVisible();
    await expect(page.locator('label:has-text("Email")')).toBeVisible();
    await expect(page.locator('label:has-text("Password")')).toBeVisible();
    await expect(page.locator('label:has-text("Confirm Password")')).toBeVisible();
    await expect(page.locator('text=Terms and Conditions')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should show validation error for empty email', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]').first();

    await emailInput.click();
    await passwordInput.click();

    await page.click('button[type="submit"]');
    await expect(page.locator('text=Email is required')).toBeVisible();
  });

  test('should show validation error for invalid email format', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]').first();

    await emailInput.fill('invalid-email');
    await passwordInput.click();

    await expect(page.locator('text=Email format is invalid')).toBeVisible();
  });

  test('should show validation error for empty password', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]').first();

    await emailInput.fill('test@example.com');
    await passwordInput.click();
    await emailInput.click();

    await page.click('button[type="submit"]');
    await expect(page.locator('text=Password is required')).toBeVisible();
  });

  test('should show validation error for short password', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]').first();
    const emailInput = page.locator('input[type="email"]');

    await passwordInput.fill('short');
    await emailInput.click();

    await expect(page.locator('text=Password must be at least 8 characters')).toBeVisible();
  });

  test('should show validation error for mismatched passwords', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]').first();
    const confirmPasswordInput = page.locator('input[type="password"]').nth(1);
    const emailInput = page.locator('input[type="email"]');

    await passwordInput.fill('Password123!');
    await confirmPasswordInput.fill('Password456!');
    await emailInput.click();

    await expect(page.locator('text=Passwords do not match')).toBeVisible();
  });

  test('should show validation error when terms not accepted', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]').first();
    const confirmPasswordInput = page.locator('input[type="password"]').nth(1);

    await emailInput.fill('test@example.com');
    await passwordInput.fill('Password123!');
    await confirmPasswordInput.fill('Password123!');

    await page.click('button[type="submit"]');
    await expect(page.locator('text=You must agree to the terms and conditions')).toBeVisible();
  });

  test('should submit form with valid data and show error', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]').first();
    const confirmPasswordInput = page.locator('input[type="password"]').nth(1);
    const termsCheckbox = page.locator('input[type="checkbox"]');
    const submitButton = page.locator('button[type="submit"]');

    // Fill in all fields with valid data
    await emailInput.fill('test@example.com');
    await passwordInput.fill('Password123!');
    await confirmPasswordInput.fill('Password123!');
    await termsCheckbox.check();

    // Submit form
    await submitButton.click();

    // Should show submitting state
    await expect(submitButton).toHaveText('Creating account...');
    await expect(submitButton).toBeDisabled();

    // Wait for simulated API call (1 second)
    await page.waitForTimeout(1500);

    // Should show error message (simulated failure)
    await expect(page.locator('text=Email already registered')).toBeVisible();

    // Button should be enabled again
    await expect(submitButton).toBeEnabled();
  });

  test('should clear terms error when checkbox is checked', async ({ page }) => {
    const termsCheckbox = page.locator('input[type="checkbox"]');
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]').first();
    const confirmPasswordInput = page.locator('input[type="password"]').nth(1);

    // Fill form without checking terms
    await emailInput.fill('test@example.com');
    await passwordInput.fill('Password123!');
    await confirmPasswordInput.fill('Password123!');

    // Submit to trigger validation
    await page.click('button[type="submit"]');
    await expect(page.locator('text=You must agree to the terms and conditions')).toBeVisible();

    // Check terms checkbox
    await termsCheckbox.check();

    // Error should be cleared
    await expect(page.locator('text=You must agree to the terms and conditions')).not.toBeVisible();
  });

  test('should have links to terms and privacy policy', async ({ page }) => {
    await expect(page.locator('a[href="/terms"]')).toBeVisible();
    await expect(page.locator('a[href="/privacy"]')).toBeVisible();
  });

  test('should have link to login page', async ({ page }) => {
    const loginLink = page.locator('text=Sign in');
    await expect(loginLink).toBeVisible();
    await loginLink.click();
    await expect(page).toHaveURL('/login');
  });

  test('should have link to home page via logo', async ({ page }) => {
    const logo = page.locator('a:has-text("PeopleFlow")').first();
    await expect(logo).toBeVisible();
    await logo.click();
    await expect(page).toHaveURL('/');
  });

  test('should validate all password requirements', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]').first();
    const emailInput = page.locator('input[type="email"]');

    // Test missing uppercase
    await passwordInput.fill('password123!');
    await emailInput.click();
    await expect(page.locator('text=Password must contain at least one uppercase letter')).toBeVisible();

    // Test missing lowercase
    await passwordInput.fill('PASSWORD123!');
    await page.waitForTimeout(100);
    await emailInput.click();
    await expect(page.locator('text=Password must contain at least one lowercase letter')).toBeVisible();

    // Test missing number
    await passwordInput.fill('Password!');
    await page.waitForTimeout(100);
    await emailInput.click();
    await expect(page.locator('text=Password must contain at least one number')).toBeVisible();

    // Test missing special character
    await passwordInput.fill('Password123');
    await page.waitForTimeout(100);
    await emailInput.click();
    await expect(page.locator('text=Password must contain at least one special character')).toBeVisible();
  });

  test('should be responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.locator('text=Create your account')).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
  });
});
