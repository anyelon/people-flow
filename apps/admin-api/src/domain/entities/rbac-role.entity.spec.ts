import { RBACRole, Permission, Operation } from './rbac-role.entity';

describe('RBACRole Entity', () => {
  describe('create', () => {
    it('should create a valid role with all required fields', () => {
      // Arrange
      const permissions: Permission[] = [
        { entity: 'users', operations: ['read', 'list'] },
        { entity: 'profiles', operations: ['read', 'write', 'list'] },
      ];

      // Act
      const result = RBACRole.create({
        roleName: 'user',
        displayName: 'Standard User',
        description: 'Can view and edit own profile',
        permissions,
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.roleName).toBe('user');
        expect(result.data.displayName).toBe('Standard User');
        expect(result.data.description).toBe('Can view and edit own profile');
        expect(result.data.permissions).toEqual(permissions);
        expect(result.data.createdAt).toBeInstanceOf(Date);
        expect(result.data.updatedAt).toBeInstanceOf(Date);
      }
    });

    it('should create role with empty description', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'guest',
        displayName: 'Guest',
        permissions: [{ entity: 'users', operations: ['read'] }],
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.description).toBe('');
      }
    });

    it('should create role with empty permissions array', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'none',
        displayName: 'No Permissions',
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.permissions).toEqual([]);
      }
    });

    it('should create role with conditions in permissions', () => {
      // Arrange
      const permissions: Permission[] = [
        {
          entity: 'profiles',
          operations: ['write'],
          conditions: { ownProfile: true },
        },
      ];

      // Act
      const result = RBACRole.create({
        roleName: 'user',
        displayName: 'User',
        permissions,
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.permissions[0].conditions).toEqual({
          ownProfile: true,
        });
      }
    });

    it('should fail if roleName is empty', () => {
      // Act
      const result = RBACRole.create({
        roleName: '',
        displayName: 'Test',
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('roleName');
      }
    });

    it('should fail if roleName is too short (less than 3 chars)', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'ab',
        displayName: 'Test',
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('roleName');
        expect(result.error.message).toContain('3');
      }
    });

    it('should fail if roleName exceeds 50 characters', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'a'.repeat(51),
        displayName: 'Test',
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('roleName');
        expect(result.error.message).toContain('50');
      }
    });

    it('should fail if roleName contains uppercase letters', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'Admin',
        displayName: 'Admin',
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('roleName');
        expect(result.error.message).toContain('lowercase');
      }
    });

    it('should fail if roleName contains special characters', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'admin-user',
        displayName: 'Admin User',
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('roleName');
        expect(result.error.message).toContain('alphanumeric');
      }
    });

    it('should allow underscore in roleName', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'admin_user',
        displayName: 'Admin User',
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(true);
    });

    it('should fail if displayName is empty', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'test',
        displayName: '',
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('displayName');
      }
    });

    it('should fail if displayName is too short (less than 3 chars)', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'test',
        displayName: 'AB',
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('displayName');
        expect(result.error.message).toContain('3');
      }
    });

    it('should fail if displayName exceeds 100 characters', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'test',
        displayName: 'A'.repeat(101),
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('displayName');
        expect(result.error.message).toContain('100');
      }
    });

    it('should fail if description exceeds 500 characters', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'test',
        displayName: 'Test Role',
        description: 'A'.repeat(501),
        permissions: [],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('description');
        expect(result.error.message).toContain('500');
      }
    });

    it('should fail if permission entity is empty', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'test',
        displayName: 'Test',
        permissions: [{ entity: '', operations: ['read'] }],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('entity');
      }
    });

    it('should fail if permission operations is empty', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'test',
        displayName: 'Test',
        permissions: [{ entity: 'users', operations: [] }],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('operations');
      }
    });

    it('should fail if permission operation is invalid', () => {
      // Act
      const result = RBACRole.create({
        roleName: 'test',
        displayName: 'Test',
        permissions: [
          { entity: 'users', operations: ['read', 'invalid' as Operation] },
        ],
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('operation');
        expect(result.error.message).toContain('invalid');
      }
    });
  });

  describe('hasPermission', () => {
    it('should return true if role has exact permission', () => {
      // Arrange
      const roleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'User',
        permissions: [
          { entity: 'users', operations: ['read', 'list'] },
          { entity: 'profiles', operations: ['read', 'write'] },
        ],
      });

      if (!roleResult.success) {
        throw new Error('Role creation failed');
      }

      // Act & Assert
      expect(roleResult.data.hasPermission('users', 'read')).toBe(true);
      expect(roleResult.data.hasPermission('users', 'list')).toBe(true);
      expect(roleResult.data.hasPermission('profiles', 'write')).toBe(true);
    });

    it('should return false if role does not have permission', () => {
      // Arrange
      const roleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'User',
        permissions: [{ entity: 'users', operations: ['read'] }],
      });

      if (!roleResult.success) {
        throw new Error('Role creation failed');
      }

      // Act & Assert
      expect(roleResult.data.hasPermission('users', 'write')).toBe(false);
      expect(roleResult.data.hasPermission('profiles', 'read')).toBe(false);
    });

    it('should return false if entity does not exist', () => {
      // Arrange
      const roleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'User',
        permissions: [{ entity: 'users', operations: ['read'] }],
      });

      if (!roleResult.success) {
        throw new Error('Role creation failed');
      }

      // Act & Assert
      expect(roleResult.data.hasPermission('nonexistent', 'read')).toBe(false);
    });
  });

  describe('updatePermissions', () => {
    it('should update permissions with new set', () => {
      // Arrange
      const roleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'User',
        permissions: [{ entity: 'users', operations: ['read'] }],
      });

      if (!roleResult.success) {
        throw new Error('Role creation failed');
      }

      const newPermissions: Permission[] = [
        { entity: 'users', operations: ['read', 'write'] },
        { entity: 'profiles', operations: ['read'] },
      ];

      // Act
      const result = roleResult.data.updatePermissions(newPermissions);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.permissions).toEqual(newPermissions);
        expect(result.data.updatedAt.getTime()).toBeGreaterThanOrEqual(
          roleResult.data.createdAt.getTime()
        );
      }
    });

    it('should fail if new permissions are invalid', () => {
      // Arrange
      const roleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'User',
        permissions: [{ entity: 'users', operations: ['read'] }],
      });

      if (!roleResult.success) {
        throw new Error('Role creation failed');
      }

      // Act
      const result = roleResult.data.updatePermissions([
        { entity: '', operations: ['read'] },
      ]);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('entity');
      }
    });
  });

  describe('updateDisplayName', () => {
    it('should update display name', () => {
      // Arrange
      const roleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'User',
        permissions: [],
      });

      if (!roleResult.success) {
        throw new Error('Role creation failed');
      }

      // Act
      const result = roleResult.data.updateDisplayName('Standard User');

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.displayName).toBe('Standard User');
      }
    });

    it('should fail if displayName is invalid', () => {
      // Arrange
      const roleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'User',
        permissions: [],
      });

      if (!roleResult.success) {
        throw new Error('Role creation failed');
      }

      // Act
      const result = roleResult.data.updateDisplayName('');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('displayName');
      }
    });
  });

  describe('updateDescription', () => {
    it('should update description', () => {
      // Arrange
      const roleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'User',
        permissions: [],
      });

      if (!roleResult.success) {
        throw new Error('Role creation failed');
      }

      // Act
      const result = roleResult.data.updateDescription('New description');

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.description).toBe('New description');
      }
    });

    it('should fail if description exceeds 500 characters', () => {
      // Arrange
      const roleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'User',
        permissions: [],
      });

      if (!roleResult.success) {
        throw new Error('Role creation failed');
      }

      // Act
      const result = roleResult.data.updateDescription('A'.repeat(501));

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('description');
      }
    });
  });
});
