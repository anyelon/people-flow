/**
 * Page Object Model for RBAC Management Page
 *
 * Encapsulates all interactions with the RBAC permissions management page.
 * Following mandatory Page Object Model pattern for E2E tests.
 */

import { Page, Locator, expect } from '@playwright/test';

export class RBACPageModel {
  readonly page: Page;
  readonly heading: Locator;
  readonly description: Locator;
  readonly permissionsTable: Locator;
  readonly saveButton: Locator;
  readonly loadingIndicator: Locator;

  constructor(
    page: Page,
    private readonly baseUrl: string,
  ) {
    this.page = page;
    this.heading = page.getByRole('heading', {
      name: /rbac management/i,
      level: 1,
    });
    this.description = page.getByText(
      /manage role-based access control permissions/i,
    );
    this.permissionsTable = page.locator('table');
    this.saveButton = page.getByRole('button', { name: /save changes/i });
    this.loadingIndicator = page.getByText(/verifying authorization/i);
  }

  /**
   * Navigate to RBAC management page
   */
  async goto() {
    await this.page.goto(`${this.baseUrl}/rbac`);
  }

  /**
   * Assert RBAC page is loaded and visible
   */
  async expectToBeVisible() {
    await expect(this.heading).toBeVisible();
    await expect(this.description).toBeVisible();
  }

  /**
   * Assert on RBAC page URL
   */
  async expectOnRBACPage() {
    await expect(this.page).toHaveURL(`${this.baseUrl}/rbac`);
    await expect(this.heading).toBeVisible();
  }

  /**
   * Assert access denied message is shown
   */
  async expectAccessDenied() {
    await expect(
      this.page.getByRole('heading', { name: /access denied/i }),
    ).toBeVisible();
    await expect(
      this.page.getByText(/only accessible to administrators/i),
    ).toBeVisible();
  }

  /**
   * Assert redirected to sign-in page
   */
  async expectRedirectedToSignIn() {
    await expect(this.page).toHaveURL(/\/login/, { timeout: 5000 });
  }

  /**
   * Assert permissions table is visible with roles
   */
  async expectPermissionsTableVisible() {
    await expect(this.permissionsTable).toBeVisible();
    // Check table headers - specifically the Role column header
    await expect(
      this.page.getByRole('columnheader', { name: 'Role' }),
    ).toBeVisible();
  }

  /**
   * Assert specific role is displayed in the table
   */
  async expectRoleVisible(roleName: string) {
    // Look in tbody to avoid header rows
    const row = this.page.locator('tbody tr', { hasText: roleName });
    await expect(row).toBeVisible();
  }

  /**
   * Get checkbox for a specific role and permission
   * @param roleName - Role name (e.g., 'admin', 'user')
   * @param entity - Entity name (e.g., 'users', 'profiles', 'rbac')
   * @param operation - Operation name (e.g., 'read', 'write', 'list', 'delete')
   */
  getPermissionCheckbox(
    roleName: string,
    entity: string,
    operation: string,
  ): Locator {
    // Find the row for the role in tbody (not header)
    const row = this.page.locator('tbody tr', { hasText: roleName });

    // Find the checkbox in the column for entity:operation
    // The table structure has headers for each entity:operation combination
    // and checkboxes in the corresponding cells
    const columnIndex = this.getColumnIndex(entity, operation);
    return row.locator(`td:nth-child(${columnIndex}) input[type="checkbox"]`);
  }

  /**
   * Helper to calculate column index for entity:operation
   * td:nth-child(1) is the Role column, then each entity has 4 operations starting at td:nth-child(2)
   */
  private getColumnIndex(entity: string, operation: string): number {
    const entities = ['users', 'profiles', 'rbac'];
    const operations = ['read', 'write', 'list', 'delete'];

    const entityIndex = entities.indexOf(entity);
    const operationIndex = operations.indexOf(operation);

    if (entityIndex === -1 || operationIndex === -1) {
      throw new Error(`Invalid entity "${entity}" or operation "${operation}"`);
    }

    // td:nth-child(1) = Role, so start permissions at td:nth-child(2)
    // 2 + (entity_index * 4 operations) + operation_index
    return 2 + entityIndex * 4 + operationIndex;
  }

  /**
   * Check if permission checkbox is checked
   */
  async isPermissionChecked(
    roleName: string,
    entity: string,
    operation: string,
  ): Promise<boolean> {
    const checkbox = this.getPermissionCheckbox(roleName, entity, operation);
    return await checkbox.isChecked();
  }

  /**
   * Toggle a permission checkbox
   */
  async togglePermission(roleName: string, entity: string, operation: string) {
    const checkbox = this.getPermissionCheckbox(roleName, entity, operation);
    await checkbox.click();
  }

  /**
   * Click save button
   */
  async clickSave() {
    await this.saveButton.click();
  }

  /**
   * Assert save button is enabled
   */
  async expectSaveButtonEnabled() {
    await expect(this.saveButton).toBeEnabled();
  }

  /**
   * Assert save button is disabled
   */
  async expectSaveButtonDisabled() {
    await expect(this.saveButton).toBeDisabled();
  }

  /**
   * Assert unsaved changes message is visible
   */
  async expectUnsavedChangesMessage() {
    await expect(
      this.page.getByText(/you have unsaved changes/i),
    ).toBeVisible();
  }

  /**
   * Assert success message is shown
   */
  async expectSuccessMessage() {
    await expect(
      this.page.getByText(/permissions updated successfully/i),
    ).toBeVisible();
  }

  /**
   * Assert error message is shown
   */
  async expectErrorMessage(message?: string) {
    if (message) {
      await expect(this.page.getByText(new RegExp(message, 'i'))).toBeVisible();
    } else {
      // Check for error card in the main content area
      const errorCard = this.page.locator(
        'main .border-destructive.bg-destructive\\/10',
      );
      await expect(errorCard).toBeVisible();
    }
  }

  /**
   * Assert loading state
   */
  async expectLoadingState() {
    await expect(this.loadingIndicator).toBeVisible();
  }

  /**
   * Wait for table to load
   */
  async waitForTableLoad() {
    await expect(this.permissionsTable).toBeVisible();
    // Wait for at least one role row to appear
    await expect(this.page.locator('tbody tr')).toHaveCount(3, {
      timeout: 10000,
    });
  }

  /**
   * Get all role names from the table
   */
  async getRoleNames(): Promise<string[]> {
    const rows = await this.page.locator('tbody tr').all();
    const roleNames: string[] = [];

    for (const row of rows) {
      const roleCell = row.locator('td:first-child');
      const text = await roleCell.textContent();
      if (text) {
        // Extract just the role display name from the cell
        const lines = text.split('\n').map((line) => line.trim());
        roleNames.push(lines[0]);
      }
    }

    return roleNames;
  }

  /**
   * Assert specific permissions are set for a role
   */
  async expectPermissionsForRole(
    roleName: string,
    expectedPermissions: {
      entity: string;
      operations: string[];
    }[],
  ) {
    for (const { entity, operations } of expectedPermissions) {
      for (const operation of operations) {
        const isChecked = await this.isPermissionChecked(
          roleName,
          entity,
          operation,
        );
        expect(isChecked).toBe(true);
      }
    }
  }
}
