/**
 * Permission test fixtures
 * Provides consistent permission data for RBAC testing
 */

import { Permission, Operation } from '../../../admin-api/src/domain/entities/rbac-role.entity';

/**
 * Users entity permissions
 */

export const USERS_READ_PERMISSION: Permission = {
  entity: 'users',
  operations: ['read'],
  conditions: {
    ownProfile: true,
  },
};

export const USERS_WRITE_PERMISSION: Permission = {
  entity: 'users',
  operations: ['write'],
  conditions: {
    ownProfile: true,
  },
};

export const USERS_LIST_PERMISSION: Permission = {
  entity: 'users',
  operations: ['list'],
};

export const USERS_DELETE_PERMISSION: Permission = {
  entity: 'users',
  operations: ['delete'],
};

export const USERS_FULL_PERMISSION: Permission = {
  entity: 'users',
  operations: ['read', 'write', 'list', 'delete'],
};

/**
 * Profiles entity permissions
 */

export const PROFILES_READ_PERMISSION: Permission = {
  entity: 'profiles',
  operations: ['read'],
  conditions: {
    ownProfile: true,
  },
};

export const PROFILES_WRITE_PERMISSION: Permission = {
  entity: 'profiles',
  operations: ['write'],
  conditions: {
    ownProfile: true,
  },
};

export const PROFILES_LIST_PERMISSION: Permission = {
  entity: 'profiles',
  operations: ['list'],
};

export const PROFILES_DELETE_PERMISSION: Permission = {
  entity: 'profiles',
  operations: ['delete'],
};

export const PROFILES_FULL_PERMISSION: Permission = {
  entity: 'profiles',
  operations: ['read', 'write', 'list', 'delete'],
};

/**
 * RBAC entity permissions
 */

export const RBAC_READ_PERMISSION: Permission = {
  entity: 'rbac',
  operations: ['read'],
};

export const RBAC_WRITE_PERMISSION: Permission = {
  entity: 'rbac',
  operations: ['write'],
};

export const RBAC_LIST_PERMISSION: Permission = {
  entity: 'rbac',
  operations: ['list'],
};

export const RBAC_DELETE_PERMISSION: Permission = {
  entity: 'rbac',
  operations: ['delete'],
};

export const RBAC_FULL_PERMISSION: Permission = {
  entity: 'rbac',
  operations: ['read', 'write', 'list', 'delete'],
};

/**
 * Roles entity permissions
 */

export const ROLES_READ_PERMISSION: Permission = {
  entity: 'roles',
  operations: ['read'],
};

export const ROLES_WRITE_PERMISSION: Permission = {
  entity: 'roles',
  operations: ['write'],
};

export const ROLES_LIST_PERMISSION: Permission = {
  entity: 'roles',
  operations: ['list'],
};

export const ROLES_DELETE_PERMISSION: Permission = {
  entity: 'roles',
  operations: ['delete'],
};

export const ROLES_FULL_PERMISSION: Permission = {
  entity: 'roles',
  operations: ['read', 'write', 'list', 'delete'],
};

/**
 * Admin-level permission sets
 * Full access to all entities
 */
export const ADMIN_PERMISSIONS: Permission[] = [
  USERS_FULL_PERMISSION,
  PROFILES_FULL_PERMISSION,
  RBAC_FULL_PERMISSION,
  ROLES_FULL_PERMISSION,
];

/**
 * User-level permission sets
 * Read/write own profile only
 */
export const USER_PERMISSIONS: Permission[] = [
  USERS_READ_PERMISSION,
  USERS_WRITE_PERMISSION,
  PROFILES_READ_PERMISSION,
  PROFILES_WRITE_PERMISSION,
];

/**
 * Guest-level permission sets
 * Read-only access to own profile
 */
export const GUEST_PERMISSIONS: Permission[] = [
  USERS_READ_PERMISSION,
  PROFILES_READ_PERMISSION,
];

/**
 * Empty permission set
 * For testing users with no permissions
 */
export const NO_PERMISSIONS: Permission[] = [];

/**
 * Create a custom permission
 * Useful for generating dynamic test permissions
 */
export function createPermission(
  entity: string,
  operations: Operation[],
  conditions?: Record<string, unknown>
): Permission {
  return {
    entity,
    operations,
    ...(conditions && { conditions }),
  };
}

/**
 * Permission templates for common scenarios
 */
export const PERMISSION_TEMPLATES = {
  readOwn: (entity: string): Permission => ({
    entity,
    operations: ['read'],
    conditions: { ownProfile: true },
  }),

  writeOwn: (entity: string): Permission => ({
    entity,
    operations: ['write'],
    conditions: { ownProfile: true },
  }),

  readAll: (entity: string): Permission => ({
    entity,
    operations: ['read'],
  }),

  writeAll: (entity: string): Permission => ({
    entity,
    operations: ['write'],
  }),

  listAll: (entity: string): Permission => ({
    entity,
    operations: ['list'],
  }),

  deleteAll: (entity: string): Permission => ({
    entity,
    operations: ['delete'],
  }),

  fullAccess: (entity: string): Permission => ({
    entity,
    operations: ['read', 'write', 'list', 'delete'],
  }),
};
