/**
 * Unit tests for RBACService
 *
 * Tests RBAC permission checking and user permission retrieval.
 * Following TDD - these tests should FAIL until implementation is complete.
 *
 * Responsibilities:
 * - Check if a user's role has a specific permission for an entity
 * - Get all permissions for a user based on their role
 * - Handle cases where role doesn't exist
 * - Handle cases where permission check fails
 */

import { RBACService } from './rbac-service';
import { RBACRepository } from '../../domain/repositories/rbac-repository.interface';
import { RBACRole } from '../../domain/entities/rbac-role.entity';

describe('RBACService', () => {
  let rbacService: RBACService;
  let mockRBACRepository: jest.Mocked<RBACRepository>;

  beforeEach(() => {
    // Create mock repository
    mockRBACRepository = {
      findByRoleName: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      exists: jest.fn(),
      countUsersWithRole: jest.fn(),
    };

    // Create service instance
    rbacService = new RBACService(mockRBACRepository);
  });

  describe('checkPermission', () => {
    test('returns true when user role has the required permission', async () => {
      // Arrange: Mock admin role with full permissions
      const adminRoleResult = RBACRole.create({
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full system access',
        permissions: [
          {
            entity: 'users',
            operations: ['read', 'write', 'list', 'delete'],
          },
        ],
      });

      expect(adminRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: adminRoleResult.data,
      });

      // Act: Check if admin has 'write' permission on 'users'
      const result = await rbacService.checkPermission(
        'admin',
        'users',
        'write',
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
      expect(mockRBACRepository.findByRoleName).toHaveBeenCalledWith('admin');
    });

    test('returns false when user role does not have the required permission', async () => {
      // Arrange: Mock guest role with read-only permissions
      const guestRoleResult = RBACRole.create({
        roleName: 'guest',
        displayName: 'Guest',
        description: 'View-only access',
        permissions: [
          {
            entity: 'users',
            operations: ['read'],
          },
        ],
      });

      expect(guestRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: guestRoleResult.data,
      });

      // Act: Check if guest has 'write' permission on 'users'
      const result = await rbacService.checkPermission(
        'guest',
        'users',
        'write',
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBe(false);
      expect(mockRBACRepository.findByRoleName).toHaveBeenCalledWith('guest');
    });

    test('returns false when user role does not have permissions for the entity', async () => {
      // Arrange: Mock user role without permissions for 'rbac' entity
      const userRoleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'Regular User',
        description: 'Standard user access',
        permissions: [
          {
            entity: 'profiles',
            operations: ['read', 'write'],
          },
        ],
      });

      expect(userRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: userRoleResult.data,
      });

      // Act: Check if user has 'read' permission on 'rbac'
      const result = await rbacService.checkPermission('user', 'rbac', 'read');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBe(false);
    });

    test('returns error when role does not exist', async () => {
      // Arrange: Mock role not found
      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: null,
      });

      // Act: Check permission for non-existent role
      const result = await rbacService.checkPermission(
        'nonexistent',
        'users',
        'read',
      );

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toMatch(/role.*not found/i);
    });

    test('returns error when repository fails', async () => {
      // Arrange: Mock repository error
      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: false,
        error: new Error('Database connection failed'),
      });

      // Act: Check permission
      const result = await rbacService.checkPermission(
        'admin',
        'users',
        'read',
      );

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toMatch(/database connection failed/i);
    });

    test('handles case-insensitive role names', async () => {
      // Arrange: Mock admin role
      const adminRoleResult = RBACRole.create({
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full system access',
        permissions: [
          {
            entity: 'users',
            operations: ['read', 'write', 'list', 'delete'],
          },
        ],
      });

      expect(adminRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: adminRoleResult.data,
      });

      // Act: Check permission with uppercase role name
      const result = await rbacService.checkPermission(
        'ADMIN',
        'users',
        'write',
      );

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
      // Verify roleName was normalized to lowercase
      expect(mockRBACRepository.findByRoleName).toHaveBeenCalledWith('admin');
    });
  });

  describe('getUserPermissions', () => {
    test('returns all permissions for a given role', async () => {
      // Arrange: Mock user role with multiple permissions
      const userRoleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'Regular User',
        description: 'Standard user access',
        permissions: [
          {
            entity: 'profiles',
            operations: ['read', 'write'],
            conditions: { ownOnly: true },
          },
          {
            entity: 'users',
            operations: ['read'],
          },
        ],
      });

      expect(userRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: userRoleResult.data,
      });

      // Act: Get all permissions for user role
      const result = await rbacService.getUserPermissions('user');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.length).toBe(2);
      if (userRoleResult.data) {
        expect(result.data).toEqual(userRoleResult.data.permissions);
      }
      expect(mockRBACRepository.findByRoleName).toHaveBeenCalledWith('user');
    });

    test('returns empty array when role has no permissions', async () => {
      // Arrange: Mock role with empty permissions
      const emptyRoleResult = RBACRole.create({
        roleName: 'empty',
        displayName: 'Empty Role',
        description: 'Role with no permissions',
        permissions: [],
      });

      expect(emptyRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: emptyRoleResult.data,
      });

      // Act: Get permissions for empty role
      const result = await rbacService.getUserPermissions('empty');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.length).toBe(0);
      expect(result.data).toEqual([]);
    });

    test('returns error when role does not exist', async () => {
      // Arrange: Mock role not found
      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: null,
      });

      // Act: Get permissions for non-existent role
      const result = await rbacService.getUserPermissions('nonexistent');

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toMatch(/role.*not found/i);
    });

    test('returns error when repository fails', async () => {
      // Arrange: Mock repository error
      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: false,
        error: new Error('Database connection failed'),
      });

      // Act: Get permissions
      const result = await rbacService.getUserPermissions('admin');

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toMatch(/database connection failed/i);
    });

    test('handles case-insensitive role names', async () => {
      // Arrange: Mock admin role
      const adminRoleResult = RBACRole.create({
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full system access',
        permissions: [
          {
            entity: 'users',
            operations: ['read', 'write', 'list', 'delete'],
          },
        ],
      });

      expect(adminRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: adminRoleResult.data,
      });

      // Act: Get permissions with uppercase role name
      const result = await rbacService.getUserPermissions('ADMIN');

      // Assert
      expect(result.success).toBe(true);
      if (adminRoleResult.data) {
        expect(result.data).toEqual(adminRoleResult.data.permissions);
      }
      // Verify roleName was normalized to lowercase
      expect(mockRBACRepository.findByRoleName).toHaveBeenCalledWith('admin');
    });
  });

  describe('listRoles', () => {
    test('returns all RBAC roles from repository', async () => {
      // Arrange: Mock multiple roles
      const adminRoleResult = RBACRole.create({
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full system access',
        permissions: [
          {
            entity: 'users',
            operations: ['read', 'write', 'list', 'delete'],
          },
        ],
      });

      const userRoleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'Standard User',
        description: 'Standard user access',
        permissions: [
          {
            entity: 'profiles',
            operations: ['read', 'write'],
          },
        ],
      });

      expect(adminRoleResult.success).toBe(true);
      expect(userRoleResult.success).toBe(true);

      mockRBACRepository.findAll.mockResolvedValue({
        success: true,
        data: [adminRoleResult.data!, userRoleResult.data!],
      });

      // Act: Get all roles
      const result = await rbacService.listRoles();

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.length).toBe(2);
      expect(result.data?.[0].roleName).toBe('admin');
      expect(result.data?.[1].roleName).toBe('user');
      expect(mockRBACRepository.findAll).toHaveBeenCalled();
    });

    test('returns empty array when no roles exist', async () => {
      // Arrange: Mock empty roles list
      mockRBACRepository.findAll.mockResolvedValue({
        success: true,
        data: [],
      });

      // Act: Get all roles
      const result = await rbacService.listRoles();

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.length).toBe(0);
    });

    test('returns error when repository fails', async () => {
      // Arrange: Mock repository error
      mockRBACRepository.findAll.mockResolvedValue({
        success: false,
        error: new Error('Database connection failed'),
      });

      // Act: Get all roles
      const result = await rbacService.listRoles();

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toMatch(/database connection failed/i);
    });
  });

  describe('getRole', () => {
    test('returns role by roleName', async () => {
      // Arrange: Mock admin role
      const adminRoleResult = RBACRole.create({
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full system access',
        permissions: [
          {
            entity: 'users',
            operations: ['read', 'write', 'list', 'delete'],
          },
        ],
      });

      expect(adminRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: adminRoleResult.data,
      });

      // Act: Get specific role
      const result = await rbacService.getRole('admin');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.roleName).toBe('admin');
      expect(result.data?.displayName).toBe('Administrator');
      expect(mockRBACRepository.findByRoleName).toHaveBeenCalledWith('admin');
    });

    test('returns null when role does not exist', async () => {
      // Arrange: Mock role not found
      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: null,
      });

      // Act: Get non-existent role
      const result = await rbacService.getRole('nonexistent');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeNull();
    });

    test('handles case-insensitive role names', async () => {
      // Arrange: Mock admin role
      const adminRoleResult = RBACRole.create({
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full system access',
        permissions: [
          {
            entity: 'users',
            operations: ['read', 'write', 'list', 'delete'],
          },
        ],
      });

      expect(adminRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: adminRoleResult.data,
      });

      // Act: Get role with uppercase name
      const result = await rbacService.getRole('ADMIN');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data?.roleName).toBe('admin');
      // Verify roleName was normalized to lowercase
      expect(mockRBACRepository.findByRoleName).toHaveBeenCalledWith('admin');
    });

    test('returns error when repository fails', async () => {
      // Arrange: Mock repository error
      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: false,
        error: new Error('Database error'),
      });

      // Act: Get role
      const result = await rbacService.getRole('admin');

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toMatch(/database error/i);
    });
  });

  describe('updateRole', () => {
    test('successfully updates role permissions', async () => {
      // Arrange: Mock existing role
      const existingRoleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'Standard User',
        description: 'Standard user access',
        permissions: [
          {
            entity: 'profiles',
            operations: ['read'],
          },
        ],
      });

      expect(existingRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: existingRoleResult.data,
      });

      const newPermissions = [
        {
          entity: 'profiles',
          operations: ['read' as const, 'write' as const],
        },
      ];

      mockRBACRepository.update.mockResolvedValue({
        success: true,
        data: existingRoleResult.data!,
      });

      // Act: Update permissions
      const result = await rbacService.updateRole('user', {
        permissions: newPermissions,
      });

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(mockRBACRepository.update).toHaveBeenCalled();
    });

    test('successfully updates role displayName', async () => {
      // Arrange: Mock existing role
      const existingRoleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'Standard User',
        description: 'Standard user access',
        permissions: [
          {
            entity: 'profiles',
            operations: ['read'],
          },
        ],
      });

      expect(existingRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: existingRoleResult.data,
      });

      mockRBACRepository.update.mockResolvedValue({
        success: true,
        data: existingRoleResult.data!,
      });

      // Act: Update displayName
      const result = await rbacService.updateRole('user', {
        displayName: 'Regular User',
      });

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(mockRBACRepository.update).toHaveBeenCalled();
    });

    test('successfully updates role description', async () => {
      // Arrange: Mock existing role
      const existingRoleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'Standard User',
        description: 'Standard user access',
        permissions: [
          {
            entity: 'profiles',
            operations: ['read'],
          },
        ],
      });

      expect(existingRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: existingRoleResult.data,
      });

      mockRBACRepository.update.mockResolvedValue({
        success: true,
        data: existingRoleResult.data!,
      });

      // Act: Update description
      const result = await rbacService.updateRole('user', {
        description: 'Updated description',
      });

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(mockRBACRepository.update).toHaveBeenCalled();
    });

    test('prevents removing admin role if it would leave no admins', async () => {
      // Arrange: Mock admin role with admin permissions
      const adminRoleResult = RBACRole.create({
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full system access',
        permissions: [
          {
            entity: 'users',
            operations: ['read', 'write', 'list', 'delete'],
          },
          {
            entity: 'rbac',
            operations: ['read', 'write', 'list', 'delete'],
          },
        ],
      });

      expect(adminRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: adminRoleResult.data,
      });

      // Mock only 1 user with admin role
      mockRBACRepository.countUsersWithRole.mockResolvedValue({
        success: true,
        data: 1,
      });

      // Mock more than 0 users would lose admin access with new permissions
      const newPermissions = [
        {
          entity: 'users',
          operations: ['read' as const],
        },
      ];

      // Act: Try to remove admin permissions
      const result = await rbacService.updateRole('admin', {
        permissions: newPermissions,
      });

      // Assert: Should fail to prevent removing last admin
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toMatch(/cannot remove.*admin/i);
      expect(mockRBACRepository.update).not.toHaveBeenCalled();
    });

    test('allows removing admin permissions if multiple admins exist', async () => {
      // Arrange: Mock admin role
      const adminRoleResult = RBACRole.create({
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full system access',
        permissions: [
          {
            entity: 'users',
            operations: ['read', 'write', 'list', 'delete'],
          },
          {
            entity: 'rbac',
            operations: ['read', 'write', 'list', 'delete'],
          },
        ],
      });

      expect(adminRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: adminRoleResult.data,
      });

      // Mock 3 users with admin role
      mockRBACRepository.countUsersWithRole.mockResolvedValue({
        success: true,
        data: 3,
      });

      mockRBACRepository.update.mockResolvedValue({
        success: true,
        data: adminRoleResult.data!,
      });

      const newPermissions = [
        {
          entity: 'users',
          operations: ['read' as const],
        },
      ];

      // Act: Update permissions (reducing admin access)
      const result = await rbacService.updateRole('admin', {
        permissions: newPermissions,
      });

      // Assert: Should succeed because multiple admins exist
      expect(result.success).toBe(true);
      expect(mockRBACRepository.update).toHaveBeenCalled();
    });

    test('returns error when role does not exist', async () => {
      // Arrange: Mock role not found
      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: null,
      });

      // Act: Update non-existent role
      const result = await rbacService.updateRole('nonexistent', {
        displayName: 'New Name',
      });

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toMatch(/role.*not found/i);
      expect(mockRBACRepository.update).not.toHaveBeenCalled();
    });

    test('returns error when repository fails', async () => {
      // Arrange: Mock repository error
      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: false,
        error: new Error('Database error'),
      });

      // Act: Update role
      const result = await rbacService.updateRole('admin', {
        displayName: 'New Name',
      });

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toMatch(/database error/i);
      expect(mockRBACRepository.update).not.toHaveBeenCalled();
    });

    test('handles case-insensitive role names', async () => {
      // Arrange: Mock role
      const userRoleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'Standard User',
        description: 'Standard user access',
        permissions: [
          {
            entity: 'profiles',
            operations: ['read'],
          },
        ],
      });

      expect(userRoleResult.success).toBe(true);

      mockRBACRepository.findByRoleName.mockResolvedValue({
        success: true,
        data: userRoleResult.data,
      });

      mockRBACRepository.update.mockResolvedValue({
        success: true,
        data: userRoleResult.data!,
      });

      // Act: Update with uppercase role name
      const result = await rbacService.updateRole('USER', {
        displayName: 'Updated User',
      });

      // Assert
      expect(result.success).toBe(true);
      // Verify roleName was normalized to lowercase
      expect(mockRBACRepository.findByRoleName).toHaveBeenCalledWith('user');
    });
  });

  describe('createRole', () => {
    test('creates a new role with valid data', async () => {
      // Arrange: Role doesn't exist yet
      mockRBACRepository.exists.mockResolvedValue({
        success: true,
        data: false,
      });

      const newRoleResult = RBACRole.create({
        roleName: 'moderator',
        displayName: 'Moderator',
        description: 'Can moderate content',
        permissions: [
          {
            entity: 'posts',
            operations: ['read', 'write', 'delete'],
          },
        ],
      });

      expect(newRoleResult.success).toBe(true);

      mockRBACRepository.create.mockResolvedValue({
        success: true,
        data: newRoleResult.data!,
      });

      // Act: Create new role
      const result = await rbacService.createRole({
        roleName: 'moderator',
        displayName: 'Moderator',
        description: 'Can moderate content',
        permissions: [
          {
            entity: 'posts',
            operations: ['read', 'write', 'delete'],
          },
        ],
      });

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.roleName).toBe('moderator');
      expect(result.data?.displayName).toBe('Moderator');
      expect(mockRBACRepository.exists).toHaveBeenCalledWith('moderator');
      expect(mockRBACRepository.create).toHaveBeenCalled();
    });

    test('fails when role name already exists', async () => {
      // Arrange: Role already exists
      mockRBACRepository.exists.mockResolvedValue({
        success: true,
        data: true,
      });

      // Act: Attempt to create duplicate role
      const result = await rbacService.createRole({
        roleName: 'admin',
        displayName: 'Another Admin',
        description: 'Duplicate role',
        permissions: [
          {
            entity: 'users',
            operations: ['read'],
          },
        ],
      });

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toContain('already exists');
      expect(mockRBACRepository.exists).toHaveBeenCalledWith('admin');
      expect(mockRBACRepository.create).not.toHaveBeenCalled();
    });

    test('normalizes role name to lowercase', async () => {
      // Arrange
      mockRBACRepository.exists.mockResolvedValue({
        success: true,
        data: false,
      });

      const newRoleResult = RBACRole.create({
        roleName: 'editor',
        displayName: 'Content Editor',
        description: 'Can edit content',
        permissions: [
          {
            entity: 'posts',
            operations: ['read', 'write'],
          },
        ],
      });

      expect(newRoleResult.success).toBe(true);

      mockRBACRepository.create.mockResolvedValue({
        success: true,
        data: newRoleResult.data!,
      });

      // Act: Create role with uppercase name
      const result = await rbacService.createRole({
        roleName: 'EDITOR',
        displayName: 'Content Editor',
        description: 'Can edit content',
        permissions: [
          {
            entity: 'posts',
            operations: ['read', 'write'],
          },
        ],
      });

      // Assert
      expect(result.success).toBe(true);
      // Verify roleName was normalized to lowercase
      expect(mockRBACRepository.exists).toHaveBeenCalledWith('editor');
    });

    test('validates that permissions array is not empty', async () => {
      // Arrange: Role doesn't exist
      mockRBACRepository.exists.mockResolvedValue({
        success: true,
        data: false,
      });

      // Act: Attempt to create role with empty permissions
      const result = await rbacService.createRole({
        roleName: 'viewer',
        displayName: 'Viewer',
        description: 'Read-only access',
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toContain('at least one permission');
      expect(mockRBACRepository.create).not.toHaveBeenCalled();
    });

    test('handles repository creation error', async () => {
      // Arrange
      mockRBACRepository.exists.mockResolvedValue({
        success: true,
        data: false,
      });

      mockRBACRepository.create.mockResolvedValue({
        success: false,
        error: new Error('Database connection failed'),
      });

      // Act
      const result = await rbacService.createRole({
        roleName: 'tester',
        displayName: 'Tester',
        description: 'Testing role',
        permissions: [
          {
            entity: 'tests',
            operations: ['read'],
          },
        ],
      });

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toContain('Database connection failed');
    });
  });
});
