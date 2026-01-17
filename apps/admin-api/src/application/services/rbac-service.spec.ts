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
});
