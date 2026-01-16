import { Result } from '../types/result';

export type Operation = 'read' | 'write' | 'list' | 'delete';

export interface Permission {
  entity: string;
  operations: Operation[];
  conditions?: Record<string, unknown>;
}

export interface RBACRoleProps {
  roleName: string;
  displayName: string;
  description?: string;
  permissions: Permission[];
  createdAt?: Date;
  updatedAt?: Date;
}

export class RBACRole {
  private constructor(
    public readonly roleName: string,
    public readonly displayName: string,
    public readonly description: string,
    public readonly permissions: Permission[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date
  ) {}

  static create(props: RBACRoleProps): Result<RBACRole> {
    // Validate roleName
    if (!props.roleName || props.roleName.trim() === '') {
      return {
        success: false,
        error: new Error('roleName is required and cannot be empty'),
      };
    }

    if (props.roleName.length < 3) {
      return {
        success: false,
        error: new Error('roleName must be at least 3 characters'),
      };
    }

    if (props.roleName.length > 50) {
      return {
        success: false,
        error: new Error('roleName must not exceed 50 characters'),
      };
    }

    // Validate roleName format: lowercase alphanumeric + underscore only
    const roleNameRegex = /^[a-z0-9_]+$/;
    if (!roleNameRegex.test(props.roleName)) {
      return {
        success: false,
        error: new Error(
          'roleName must be lowercase and contain only alphanumeric characters and underscores'
        ),
      };
    }

    // Validate displayName
    if (!props.displayName || props.displayName.trim() === '') {
      return {
        success: false,
        error: new Error('displayName is required and cannot be empty'),
      };
    }

    if (props.displayName.length < 3) {
      return {
        success: false,
        error: new Error('displayName must be at least 3 characters'),
      };
    }

    if (props.displayName.length > 100) {
      return {
        success: false,
        error: new Error('displayName must not exceed 100 characters'),
      };
    }

    // Validate description
    const description = props.description || '';
    if (description.length > 500) {
      return {
        success: false,
        error: new Error('description must not exceed 500 characters'),
      };
    }

    // Validate permissions
    const validationResult = this.validatePermissions(props.permissions);
    if (!validationResult.success) {
      return validationResult;
    }

    const now = new Date();

    return {
      success: true,
      data: new RBACRole(
        props.roleName,
        props.displayName,
        description,
        props.permissions,
        props.createdAt || now,
        props.updatedAt || now
      ),
    };
  }

  private static validatePermissions(
    permissions: Permission[]
  ): Result<null> {
    const validOperations: Operation[] = ['read', 'write', 'list', 'delete'];

    for (const permission of permissions) {
      // Validate entity
      if (!permission.entity || permission.entity.trim() === '') {
        return {
          success: false,
          error: new Error('Permission entity is required and cannot be empty'),
        };
      }

      // Validate operations
      if (
        !permission.operations ||
        !Array.isArray(permission.operations) ||
        permission.operations.length === 0
      ) {
        return {
          success: false,
          error: new Error(
            'Permission operations are required and must be a non-empty array'
          ),
        };
      }

      // Validate each operation
      for (const operation of permission.operations) {
        if (!validOperations.includes(operation)) {
          return {
            success: false,
            error: new Error(
              `Invalid operation '${operation}'. Must be one of: ${validOperations.join(', ')}`
            ),
          };
        }
      }
    }

    return { success: true, data: null };
  }

  hasPermission(entity: string, operation: Operation): boolean {
    const permission = this.permissions.find((p) => p.entity === entity);
    if (!permission) {
      return false;
    }

    return permission.operations.includes(operation);
  }

  updatePermissions(newPermissions: Permission[]): Result<RBACRole> {
    // Validate new permissions
    const validationResult = RBACRole.validatePermissions(newPermissions);
    if (!validationResult.success) {
      return validationResult as Result<RBACRole>;
    }

    return {
      success: true,
      data: new RBACRole(
        this.roleName,
        this.displayName,
        this.description,
        newPermissions,
        this.createdAt,
        new Date()
      ),
    };
  }

  updateDisplayName(newDisplayName: string): Result<RBACRole> {
    // Validate displayName
    if (!newDisplayName || newDisplayName.trim() === '') {
      return {
        success: false,
        error: new Error('displayName is required and cannot be empty'),
      };
    }

    if (newDisplayName.length < 3) {
      return {
        success: false,
        error: new Error('displayName must be at least 3 characters'),
      };
    }

    if (newDisplayName.length > 100) {
      return {
        success: false,
        error: new Error('displayName must not exceed 100 characters'),
      };
    }

    return {
      success: true,
      data: new RBACRole(
        this.roleName,
        newDisplayName,
        this.description,
        this.permissions,
        this.createdAt,
        new Date()
      ),
    };
  }

  updateDescription(newDescription: string): Result<RBACRole> {
    if (newDescription.length > 500) {
      return {
        success: false,
        error: new Error('description must not exceed 500 characters'),
      };
    }

    return {
      success: true,
      data: new RBACRole(
        this.roleName,
        this.displayName,
        newDescription,
        this.permissions,
        this.createdAt,
        new Date()
      ),
    };
  }
}
