import { Result } from '../types/result';
import {
  roleNameSchema,
  roleDisplayNameSchema,
  roleDescriptionSchema,
  permissionSchema,
  type Operation as ZodOperation,
  type Permission as ZodPermission,
} from '@my-workspace/validation';

export type Operation = ZodOperation;
export type Permission = ZodPermission;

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
    public readonly updatedAt: Date,
  ) {}

  static create(props: RBACRoleProps): Result<RBACRole> {
    // Validate roleName using Zod schema
    const roleNameResult = roleNameSchema.safeParse(props.roleName);
    if (!roleNameResult.success) {
      return {
        success: false,
        error: new Error(roleNameResult.error.issues[0].message),
      };
    }

    // Validate displayName using Zod schema
    const displayNameResult = roleDisplayNameSchema.safeParse(
      props.displayName,
    );
    if (!displayNameResult.success) {
      return {
        success: false,
        error: new Error(displayNameResult.error.issues[0].message),
      };
    }

    // Validate description using Zod schema
    const descriptionResult = roleDescriptionSchema.safeParse(
      props.description || '',
    );
    if (!descriptionResult.success) {
      return {
        success: false,
        error: new Error(descriptionResult.error.issues[0].message),
      };
    }

    // Validate permissions using Zod schema
    const validationResult = this.validatePermissions(props.permissions);
    if (!validationResult.success) {
      return validationResult;
    }

    const now = new Date();

    return {
      success: true,
      data: new RBACRole(
        roleNameResult.data,
        displayNameResult.data,
        descriptionResult.data,
        props.permissions,
        props.createdAt || now,
        props.updatedAt || now,
      ),
    };
  }

  private static validatePermissions(permissions: Permission[]): Result<null> {
    for (const permission of permissions) {
      const permissionResult = permissionSchema.safeParse(permission);
      if (!permissionResult.success) {
        return {
          success: false,
          error: new Error(permissionResult.error.issues[0].message),
        };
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
      return {
        success: false,
        error: validationResult.error,
      };
    }

    return {
      success: true,
      data: new RBACRole(
        this.roleName,
        this.displayName,
        this.description,
        newPermissions,
        this.createdAt,
        new Date(),
      ),
    };
  }

  updateDisplayName(newDisplayName: string): Result<RBACRole> {
    // Validate displayName using Zod schema
    const displayNameResult = roleDisplayNameSchema.safeParse(newDisplayName);
    if (!displayNameResult.success) {
      return {
        success: false,
        error: new Error(displayNameResult.error.issues[0].message),
      };
    }

    return {
      success: true,
      data: new RBACRole(
        this.roleName,
        displayNameResult.data,
        this.description,
        this.permissions,
        this.createdAt,
        new Date(),
      ),
    };
  }

  updateDescription(newDescription: string): Result<RBACRole> {
    // Validate description using Zod schema
    const descriptionResult = roleDescriptionSchema.safeParse(newDescription);
    if (!descriptionResult.success) {
      return {
        success: false,
        error: new Error(descriptionResult.error.issues[0].message),
      };
    }

    return {
      success: true,
      data: new RBACRole(
        this.roleName,
        this.displayName,
        descriptionResult.data,
        this.permissions,
        this.createdAt,
        new Date(),
      ),
    };
  }
}
