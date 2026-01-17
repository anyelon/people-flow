/**
 * RBAC Role test fixtures
 * Provides consistent role data for RBAC testing
 */

import { Permission } from '@my-workspace/validation';
import {
  ADMIN_PERMISSIONS,
  USER_PERMISSIONS,
  GUEST_PERMISSIONS,
} from './permissions.fixture';

/**
 * Role fixture data matching RBACRole schema from data-model.md
 */
export interface RoleFixture {
  roleName: string;
  displayName: string;
  description: string;
  permissions: Permission[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Admin role fixture
 * Full system access - can manage all entities
 */
export const ADMIN_ROLE: RoleFixture = {
  roleName: 'admin',
  displayName: 'Administrator',
  description: 'Full system access with all permissions',
  permissions: ADMIN_PERMISSIONS,
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
};

/**
 * User role fixture
 * Standard user - can read and write own profile
 */
export const USER_ROLE: RoleFixture = {
  roleName: 'user',
  displayName: 'User',
  description: 'Standard user with access to own profile',
  permissions: USER_PERMISSIONS,
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
};

/**
 * Guest role fixture
 * Limited access - read-only on own profile
 */
export const GUEST_ROLE: RoleFixture = {
  roleName: 'guest',
  displayName: 'Guest',
  description: 'Read-only access to own profile',
  permissions: GUEST_PERMISSIONS,
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
};

/**
 * Manager role fixture
 * Extended permissions - can list and read all users
 */
export const MANAGER_ROLE: RoleFixture = {
  roleName: 'manager',
  displayName: 'Manager',
  description: 'Extended permissions to view team members',
  permissions: [
    ...USER_PERMISSIONS,
    {
      entity: 'users',
      operations: ['list'],
    },
    {
      entity: 'profiles',
      operations: ['list'],
    },
  ],
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
};

/**
 * Support role fixture
 * Support staff - can read all users but not modify
 */
export const SUPPORT_ROLE: RoleFixture = {
  roleName: 'support',
  displayName: 'Support Staff',
  description: 'Read-only access to all users for support purposes',
  permissions: [
    {
      entity: 'users',
      operations: ['read', 'list'],
    },
    {
      entity: 'profiles',
      operations: ['read', 'list'],
    },
  ],
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
};

/**
 * Readonly role fixture
 * System role - read-only access to everything
 */
export const READONLY_ROLE: RoleFixture = {
  roleName: 'readonly',
  displayName: 'Read-Only',
  description: 'Read-only access to all entities',
  permissions: [
    {
      entity: 'users',
      operations: ['read', 'list'],
    },
    {
      entity: 'profiles',
      operations: ['read', 'list'],
    },
    {
      entity: 'rbac',
      operations: ['read', 'list'],
    },
    {
      entity: 'roles',
      operations: ['read', 'list'],
    },
  ],
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
};

/**
 * Empty role fixture
 * Role with no permissions - for testing
 */
export const EMPTY_ROLE: RoleFixture = {
  roleName: 'empty',
  displayName: 'Empty Role',
  description: 'Role with no permissions for testing',
  permissions: [],
  createdAt: new Date('2024-01-01T00:00:00Z'),
  updatedAt: new Date('2024-01-01T00:00:00Z'),
};

/**
 * Simplified role exports for component tests
 */
export const adminRole = ADMIN_ROLE;
export const userRole = USER_ROLE;
export const guestRole = GUEST_ROLE;

/**
 * Collection of all role fixtures
 */
export const ALL_ROLE_FIXTURES: RoleFixture[] = [
  ADMIN_ROLE,
  USER_ROLE,
  GUEST_ROLE,
  MANAGER_ROLE,
  SUPPORT_ROLE,
  READONLY_ROLE,
  EMPTY_ROLE,
];

/**
 * Collection of default system roles (required by application)
 */
export const DEFAULT_ROLE_FIXTURES: RoleFixture[] = [
  ADMIN_ROLE,
  USER_ROLE,
  GUEST_ROLE,
];

/**
 * Create a custom role fixture with overrides
 * Useful for generating dynamic test data
 */
export function createRoleFixture(
  overrides: Partial<RoleFixture> = {},
): RoleFixture {
  const timestamp = new Date();
  const random = Math.random().toString(36).substring(2, 8);

  return {
    roleName: `test_role_${random}`,
    displayName: 'Test Role',
    description: 'Test role for component tests',
    permissions: [],
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

/**
 * Create multiple custom role fixtures
 */
export function createRoleFixtures(
  count: number,
  overrides: Partial<RoleFixture> = {},
): RoleFixture[] {
  return Array.from({ length: count }, () => createRoleFixture(overrides));
}

/**
 * Get role by name
 * Convenience function to retrieve a specific role fixture
 */
export function getRoleByName(roleName: string): RoleFixture | undefined {
  return ALL_ROLE_FIXTURES.find((role) => role.roleName === roleName);
}
