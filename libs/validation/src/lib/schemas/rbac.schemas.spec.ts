/**
 * Unit tests for RBAC validation schemas
 *
 * Tests Zod schemas for RBAC entities including:
 * - Operation validation
 * - Permission validation
 * - Role name validation
 * - RBAC role entity schema
 */

import {
  operationSchema,
  permissionSchema,
  roleNameSchema,
  roleDisplayNameSchema,
  roleDescriptionSchema,
  rbacRoleSchema,
  type Operation,
  type Permission,
  type RBACRole,
} from './rbac.schemas';

describe('RBAC Schemas', () => {
  describe('operationSchema', () => {
    test('accepts "read" operation', () => {
      const result = operationSchema.safeParse('read');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('read');
      }
    });

    test('accepts "write" operation', () => {
      const result = operationSchema.safeParse('write');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('write');
      }
    });

    test('accepts "list" operation', () => {
      const result = operationSchema.safeParse('list');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('list');
      }
    });

    test('accepts "delete" operation', () => {
      const result = operationSchema.safeParse('delete');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('delete');
      }
    });

    test('rejects invalid operation', () => {
      const result = operationSchema.safeParse('update');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/invalid/i);
      }
    });
  });

  describe('permissionSchema', () => {
    test('accepts valid permission with single operation', () => {
      const permission: Permission = {
        entity: 'users',
        operations: ['read'],
      };
      const result = permissionSchema.safeParse(permission);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.entity).toBe('users');
        expect(result.data.operations).toEqual(['read']);
      }
    });

    test('accepts valid permission with multiple operations', () => {
      const permission: Permission = {
        entity: 'profiles',
        operations: ['read', 'write', 'list', 'delete'],
      };
      const result = permissionSchema.safeParse(permission);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.operations).toHaveLength(4);
      }
    });

    test('accepts permission with conditions', () => {
      const permission: Permission = {
        entity: 'profiles',
        operations: ['read', 'write'],
        conditions: { ownOnly: true },
      };
      const result = permissionSchema.safeParse(permission);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.conditions).toEqual({ ownOnly: true });
      }
    });

    test('rejects permission with empty entity', () => {
      const permission = {
        entity: '',
        operations: ['read'],
      };
      const result = permissionSchema.safeParse(permission);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/entity.*required/i);
      }
    });

    test('rejects permission with empty operations array', () => {
      const permission = {
        entity: 'users',
        operations: [],
      };
      const result = permissionSchema.safeParse(permission);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/at least one/i);
      }
    });

    test('rejects permission with invalid operation', () => {
      const permission = {
        entity: 'users',
        operations: ['read', 'invalid'],
      };
      const result = permissionSchema.safeParse(permission);

      expect(result.success).toBe(false);
    });
  });

  describe('roleNameSchema', () => {
    test('accepts valid role name', () => {
      const result = roleNameSchema.safeParse('admin');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('admin');
      }
    });

    test('accepts role name with underscore', () => {
      const result = roleNameSchema.safeParse('super_admin');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('super_admin');
      }
    });

    test('accepts role name with numbers', () => {
      const result = roleNameSchema.safeParse('admin123');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('admin123');
      }
    });

    test('rejects empty role name', () => {
      const result = roleNameSchema.safeParse('');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/required/i);
      }
    });

    test('rejects role name less than 3 characters', () => {
      const result = roleNameSchema.safeParse('ab');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/3 characters/i);
      }
    });

    test('rejects role name exceeding 50 characters', () => {
      const longName = 'a'.repeat(51);
      const result = roleNameSchema.safeParse(longName);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/50 characters/i);
      }
    });

    test('rejects role name with uppercase letters', () => {
      const result = roleNameSchema.safeParse('Admin');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/lowercase/i);
      }
    });

    test('rejects role name with special characters', () => {
      const result = roleNameSchema.safeParse('admin-user');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(
          /alphanumeric.*underscores/i,
        );
      }
    });

    test('rejects role name with spaces', () => {
      const result = roleNameSchema.safeParse('admin user');

      expect(result.success).toBe(false);
    });
  });

  describe('roleDisplayNameSchema', () => {
    test('accepts valid display name', () => {
      const result = roleDisplayNameSchema.safeParse('Administrator');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('Administrator');
      }
    });

    test('rejects empty display name', () => {
      const result = roleDisplayNameSchema.safeParse('');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/required/i);
      }
    });

    test('rejects display name less than 3 characters', () => {
      const result = roleDisplayNameSchema.safeParse('Ab');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/3 characters/i);
      }
    });

    test('rejects display name exceeding 100 characters', () => {
      const longName = 'a'.repeat(101);
      const result = roleDisplayNameSchema.safeParse(longName);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/100 characters/i);
      }
    });

    test('trims whitespace', () => {
      const result = roleDisplayNameSchema.safeParse('  Administrator  ');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('Administrator');
      }
    });
  });

  describe('roleDescriptionSchema', () => {
    test('accepts valid description', () => {
      const result = roleDescriptionSchema.safeParse('Full system access');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('Full system access');
      }
    });

    test('accepts empty description', () => {
      const result = roleDescriptionSchema.safeParse('');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('');
      }
    });

    test('rejects description exceeding 500 characters', () => {
      const longDescription = 'a'.repeat(501);
      const result = roleDescriptionSchema.safeParse(longDescription);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/500 characters/i);
      }
    });

    test('trims whitespace', () => {
      const result = roleDescriptionSchema.safeParse('  Full access  ');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('Full access');
      }
    });
  });

  describe('rbacRoleSchema', () => {
    const validRole: RBACRole = {
      roleName: 'admin',
      displayName: 'Administrator',
      description: 'Full system access',
      permissions: [
        {
          entity: 'users',
          operations: ['read', 'write', 'list', 'delete'],
        },
      ],
      createdAt: new Date('2026-01-16T00:00:00Z'),
      updatedAt: new Date('2026-01-16T00:00:00Z'),
    };

    test('accepts valid RBAC role', () => {
      const result = rbacRoleSchema.safeParse(validRole);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.roleName).toBe('admin');
        expect(result.data.displayName).toBe('Administrator');
        expect(result.data.description).toBe('Full system access');
        expect(result.data.permissions).toHaveLength(1);
      }
    });

    test('accepts role with multiple permissions', () => {
      const roleWithMultiplePermissions: RBACRole = {
        ...validRole,
        permissions: [
          { entity: 'users', operations: ['read', 'list'] },
          { entity: 'profiles', operations: ['read', 'write'] },
          { entity: 'reports', operations: ['read'] },
        ],
      };
      const result = rbacRoleSchema.safeParse(roleWithMultiplePermissions);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.permissions).toHaveLength(3);
      }
    });

    test('accepts role with empty permissions array', () => {
      const roleWithNoPermissions: RBACRole = {
        ...validRole,
        permissions: [],
      };
      const result = rbacRoleSchema.safeParse(roleWithNoPermissions);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.permissions).toHaveLength(0);
      }
    });

    test('accepts role with empty description', () => {
      const roleWithEmptyDescription: RBACRole = {
        ...validRole,
        description: '',
      };
      const result = rbacRoleSchema.safeParse(roleWithEmptyDescription);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.description).toBe('');
      }
    });

    test('accepts role with permission conditions', () => {
      const roleWithConditions: RBACRole = {
        ...validRole,
        permissions: [
          {
            entity: 'profiles',
            operations: ['read', 'write'],
            conditions: { ownOnly: true },
          },
        ],
      };
      const result = rbacRoleSchema.safeParse(roleWithConditions);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.permissions[0].conditions).toEqual({
          ownOnly: true,
        });
      }
    });

    test('rejects role with invalid roleName', () => {
      const invalidRole = {
        ...validRole,
        roleName: 'Admin', // Uppercase not allowed
      };
      const result = rbacRoleSchema.safeParse(invalidRole);

      expect(result.success).toBe(false);
    });

    test('rejects role with invalid displayName', () => {
      const invalidRole = {
        ...validRole,
        displayName: '', // Empty not allowed
      };
      const result = rbacRoleSchema.safeParse(invalidRole);

      expect(result.success).toBe(false);
    });

    test('rejects role with invalid permission', () => {
      const invalidRole = {
        ...validRole,
        permissions: [
          {
            entity: '', // Empty entity not allowed
            operations: ['read'],
          },
        ],
      };
      const result = rbacRoleSchema.safeParse(invalidRole);

      expect(result.success).toBe(false);
    });

    test('rejects role with missing required fields', () => {
      const incompleteRole = {
        roleName: 'admin',
      };
      const result = rbacRoleSchema.safeParse(incompleteRole);

      expect(result.success).toBe(false);
    });
  });
});
