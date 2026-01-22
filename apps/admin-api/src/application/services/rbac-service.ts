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
import {
  Operation,
  Permission,
  RBACRole,
} from '../../domain/entities/rbac-role.entity';
import { Result } from '../../domain/types/result';
import { CreateRBACRoleRequest } from '../dtos/rbac-role.dto';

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

  /**
   * List all RBAC roles
   *
   * @returns Result<RBACRole[]> - Array of all roles
   */
  async listRoles(): Promise<
    Result<import('../../domain/entities/rbac-role.entity').RBACRole[]>
  > {
    const rolesResult = await this.rbacRepository.findAll();

    if (!rolesResult.success) {
      return {
        success: false,
        error: rolesResult.error,
      };
    }

    return {
      success: true,
      data: rolesResult.data,
    };
  }

  /**
   * Get a specific role by name
   *
   * @param roleName - The role name (case-insensitive)
   * @returns Result<RBACRole | null> - The role if found, null otherwise
   */
  async getRole(
    roleName: string,
  ): Promise<
    Result<import('../../domain/entities/rbac-role.entity').RBACRole | null>
  > {
    // Normalize role name to lowercase for consistent lookups
    const normalizedRoleName = roleName.toLowerCase();

    const roleResult =
      await this.rbacRepository.findByRoleName(normalizedRoleName);

    if (!roleResult.success) {
      return {
        success: false,
        error: roleResult.error,
      };
    }

    return {
      success: true,
      data: roleResult.data,
    };
  }

  /**
   * Update a role's permissions, displayName, or description
   * Prevents removing admin role permissions if it would leave no admins
   *
   * @param roleName - The role name (case-insensitive)
   * @param updates - Fields to update (permissions, displayName, description)
   * @returns Result<RBACRole> - The updated role
   */
  async updateRole(
    roleName: string,
    updates: {
      permissions?: Permission[];
      displayName?: string;
      description?: string;
    },
  ): Promise<
    Result<import('../../domain/entities/rbac-role.entity').RBACRole>
  > {
    // Normalize role name to lowercase for consistent lookups
    const normalizedRoleName = roleName.toLowerCase();

    // Find existing role
    const roleResult =
      await this.rbacRepository.findByRoleName(normalizedRoleName);

    if (!roleResult.success) {
      return {
        success: false,
        error: roleResult.error,
      };
    }

    if (!roleResult.data) {
      return {
        success: false,
        error: new Error(`Role '${normalizedRoleName}' not found`),
      };
    }

    let updatedRole = roleResult.data;

    // Check if updating permissions for admin role
    if (updates.permissions && normalizedRoleName === 'admin') {
      // Count users with admin role
      const userCountResult =
        await this.rbacRepository.countUsersWithRole(normalizedRoleName);

      if (!userCountResult.success) {
        return {
          success: false,
          error: userCountResult.error,
        };
      }

      const adminUserCount = userCountResult.data || 0;

      // Check if new permissions would remove RBAC write/delete access
      const hasRBACWrite = updates.permissions.some(
        (perm) =>
          perm.entity === 'rbac' &&
          (perm.operations.includes('write') ||
            perm.operations.includes('delete')),
      );

      // If only 1 admin user and trying to remove RBAC permissions, block it
      if (adminUserCount === 1 && !hasRBACWrite) {
        return {
          success: false,
          error: new Error(
            'Cannot remove admin RBAC permissions: this would leave no administrators in the system',
          ),
        };
      }
    }

    // Apply updates to role entity
    if (updates.permissions) {
      const permissionsResult = updatedRole.updatePermissions(
        updates.permissions,
      );
      if (!permissionsResult.success) {
        return {
          success: false,
          error: permissionsResult.error,
        };
      }
      updatedRole = permissionsResult.data;
    }

    if (updates.displayName) {
      const displayNameResult = updatedRole.updateDisplayName(
        updates.displayName,
      );
      if (!displayNameResult.success) {
        return {
          success: false,
          error: displayNameResult.error,
        };
      }
      updatedRole = displayNameResult.data;
    }

    if (updates.description !== undefined) {
      const descriptionResult = updatedRole.updateDescription(
        updates.description,
      );
      if (!descriptionResult.success) {
        return {
          success: false,
          error: descriptionResult.error,
        };
      }
      updatedRole = descriptionResult.data;
    }

    // Persist updated role
    const updateResult = await this.rbacRepository.update(updatedRole);

    if (!updateResult.success) {
      return {
        success: false,
        error: updateResult.error,
      };
    }

    return {
      success: true,
      data: updatedRole,
    };
  }

  /**
   * Create a new RBAC role
   *
   * @param request - The role data (roleName, displayName, description, permissions)
   * @returns Result<RBACRole> - The created role
   *
   * Validates:
   * - Role name doesn't already exist (uniqueness)
   * - Role name is normalized to lowercase
   * - Permissions array is not empty
   * - Role data meets entity validation rules
   */
  async createRole(request: CreateRBACRoleRequest): Promise<Result<RBACRole>> {
    // Validate permissions array is not empty
    if (!request.permissions || request.permissions.length === 0) {
      return {
        success: false,
        error: new Error('Role must have at least one permission'),
      };
    }

    // Normalize role name to lowercase for consistent storage
    const normalizedRoleName = request.roleName.toLowerCase();

    // Check if role already exists (uniqueness validation)
    const existsResult = await this.rbacRepository.exists(normalizedRoleName);

    if (!existsResult.success) {
      return {
        success: false,
        error: existsResult.error,
      };
    }

    if (existsResult.data === true) {
      return {
        success: false,
        error: new Error(`Role '${normalizedRoleName}' already exists`),
      };
    }

    // Create role entity from request data
    const roleResult = RBACRole.create({
      roleName: normalizedRoleName,
      displayName: request.displayName,
      description: request.description,
      permissions: request.permissions,
    });

    // Handle entity validation errors
    if (!roleResult.success) {
      return {
        success: false,
        error: roleResult.error,
      };
    }

    // Persist new role to repository
    const createResult = await this.rbacRepository.create(roleResult.data!);

    if (!createResult.success) {
      return {
        success: false,
        error: createResult.error,
      };
    }

    return {
      success: true,
      data: createResult.data!,
    };
  }
}
