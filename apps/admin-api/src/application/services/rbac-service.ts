/**
 * RBAC Service
 *
 * Application service for RBAC permission checking and user permission retrieval.
 *
 * Responsibilities:
 * - Check if a user's role has a specific permission for an entity
 * - Get all permissions for a user based on their role
 * - Normalize role names to lowercase for consistent lookups
 * - Handle errors from repository layer
 *
 * Uses:
 * - RBACRepository for data access
 * - RBACRole entity for permission logic
 */

import { RBACRepository } from '../../domain/repositories/rbac-repository.interface';
import { Operation, Permission } from '../../domain/entities/rbac-role.entity';
import { Result } from '../../domain/types/result';

export class RBACService {
  constructor(private readonly rbacRepository: RBACRepository) {}

  /**
   * Check if a role has a specific permission for an entity
   *
   * @param roleName - The role name (case-insensitive)
   * @param entity - The entity name (e.g., 'users', 'profiles', 'rbac')
   * @param operation - The operation to check (e.g., 'read', 'write', 'list', 'delete')
   * @returns Result<boolean> - true if role has permission, false otherwise
   */
  async checkPermission(
    roleName: string,
    entity: string,
    operation: Operation,
  ): Promise<Result<boolean>> {
    // Normalize role name to lowercase for consistent lookups
    const normalizedRoleName = roleName.toLowerCase();

    // Find role by name
    const roleResult =
      await this.rbacRepository.findByRoleName(normalizedRoleName);

    // Handle repository errors
    if (!roleResult.success) {
      return {
        success: false,
        error: roleResult.error,
      };
    }

    // Handle role not found
    if (!roleResult.data) {
      return {
        success: false,
        error: new Error(`Role '${normalizedRoleName}' not found`),
      };
    }

    // Use RBACRole entity method to check permission
    const hasPermission = roleResult.data.hasPermission(entity, operation);

    return {
      success: true,
      data: hasPermission,
    };
  }

  /**
   * Get all permissions for a role
   *
   * @param roleName - The role name (case-insensitive)
   * @returns Result<Permission[]> - Array of permissions for the role
   */
  async getUserPermissions(roleName: string): Promise<Result<Permission[]>> {
    // Normalize role name to lowercase for consistent lookups
    const normalizedRoleName = roleName.toLowerCase();

    // Find role by name
    const roleResult =
      await this.rbacRepository.findByRoleName(normalizedRoleName);

    // Handle repository errors
    if (!roleResult.success) {
      return {
        success: false,
        error: roleResult.error,
      };
    }

    // Handle role not found
    if (!roleResult.data) {
      return {
        success: false,
        error: new Error(`Role '${normalizedRoleName}' not found`),
      };
    }

    // Return permissions array from role
    return {
      success: true,
      data: roleResult.data.permissions,
    };
  }
}
