import {
  getRoles,
  getRole,
  updateRole,
  UpdateRoleData,
  RoleData,
  Permission,
} from './rbac-client';
import * as baseClient from './base-client';

// Mock the base client
jest.mock('./base-client', () => ({
  get: jest.fn(),
  patch: jest.fn(),
  ApiError: class ApiError extends Error {
    constructor(
      message: string,
      public statusCode: number,
      public code: string,
    ) {
      super(message);
      this.name = 'ApiError';
    }
  },
}));

describe('rbac-client', () => {
  const mockPermissions: Permission[] = [
    { entity: 'users', operations: ['read', 'write', 'list', 'delete'] },
    { entity: 'profiles', operations: ['read', 'write', 'list', 'delete'] },
    { entity: 'rbac', operations: ['read', 'write', 'list', 'delete'] },
  ];

  const mockAdminRole: RoleData = {
    roleName: 'admin',
    displayName: 'Administrator',
    description: 'Full system access',
    permissions: mockPermissions,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };

  const mockUserRole: RoleData = {
    roleName: 'user',
    displayName: 'User',
    description: 'Limited access',
    permissions: [{ entity: 'profiles', operations: ['read', 'write'] }],
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getRoles', () => {
    it('should successfully retrieve all roles', async () => {
      const mockRoles = [mockAdminRole, mockUserRole];
      (baseClient.get as jest.Mock).mockResolvedValueOnce(mockRoles);

      const result = await getRoles();

      expect(result.success).toBe(true);
      expect(result.roles).toEqual(mockRoles);
      expect(result.error).toBeUndefined();
      expect(baseClient.get).toHaveBeenCalledWith('/api/rbac/roles');
    });

    it('should return empty array when no roles exist', async () => {
      (baseClient.get as jest.Mock).mockResolvedValueOnce([]);

      const result = await getRoles();

      expect(result.success).toBe(true);
      expect(result.roles).toEqual([]);
      expect(result.error).toBeUndefined();
    });

    it('should return error when API request fails with ApiError', async () => {
      const apiError = new baseClient.ApiError('Forbidden', 403, 'FORBIDDEN');
      (baseClient.get as jest.Mock).mockRejectedValueOnce(apiError);

      const result = await getRoles();

      expect(result.success).toBe(false);
      expect(result.roles).toBeUndefined();
      expect(result.error).toBe('Forbidden');
    });

    it('should return error when API request fails with generic Error', async () => {
      const error = new Error('Network error');
      (baseClient.get as jest.Mock).mockRejectedValueOnce(error);

      const result = await getRoles();

      expect(result.success).toBe(false);
      expect(result.roles).toBeUndefined();
      expect(result.error).toBe('Network error');
    });

    it('should return default error message for unknown errors', async () => {
      (baseClient.get as jest.Mock).mockRejectedValueOnce('Unknown error');

      const result = await getRoles();

      expect(result.success).toBe(false);
      expect(result.roles).toBeUndefined();
      expect(result.error).toBe('Failed to load roles');
    });
  });

  describe('getRole', () => {
    it('should successfully retrieve a specific role', async () => {
      (baseClient.get as jest.Mock).mockResolvedValueOnce(mockAdminRole);

      const result = await getRole('admin');

      expect(result.success).toBe(true);
      expect(result.role).toEqual(mockAdminRole);
      expect(result.error).toBeUndefined();
      expect(baseClient.get).toHaveBeenCalledWith('/api/rbac/roles/admin');
    });

    it('should successfully retrieve user role', async () => {
      (baseClient.get as jest.Mock).mockResolvedValueOnce(mockUserRole);

      const result = await getRole('user');

      expect(result.success).toBe(true);
      expect(result.role).toEqual(mockUserRole);
      expect(baseClient.get).toHaveBeenCalledWith('/api/rbac/roles/user');
    });

    it('should return error when role not found', async () => {
      const apiError = new baseClient.ApiError(
        'Role not found',
        404,
        'NOT_FOUND',
      );
      (baseClient.get as jest.Mock).mockRejectedValueOnce(apiError);

      const result = await getRole('nonexistent');

      expect(result.success).toBe(false);
      expect(result.role).toBeUndefined();
      expect(result.error).toBe('Role not found');
    });

    it('should return error when API request fails with ApiError', async () => {
      const apiError = new baseClient.ApiError('Forbidden', 403, 'FORBIDDEN');
      (baseClient.get as jest.Mock).mockRejectedValueOnce(apiError);

      const result = await getRole('admin');

      expect(result.success).toBe(false);
      expect(result.role).toBeUndefined();
      expect(result.error).toBe('Forbidden');
    });

    it('should return error when API request fails with generic Error', async () => {
      const error = new Error('Network timeout');
      (baseClient.get as jest.Mock).mockRejectedValueOnce(error);

      const result = await getRole('admin');

      expect(result.success).toBe(false);
      expect(result.role).toBeUndefined();
      expect(result.error).toBe('Network timeout');
    });

    it('should return default error message for unknown errors', async () => {
      (baseClient.get as jest.Mock).mockRejectedValueOnce('Unknown error');

      const result = await getRole('admin');

      expect(result.success).toBe(false);
      expect(result.role).toBeUndefined();
      expect(result.error).toBe('Failed to load role');
    });
  });

  describe('updateRole', () => {
    const updateData: UpdateRoleData = {
      displayName: 'Super Administrator',
      description: 'Updated description',
    };

    it('should successfully update role with displayName and description', async () => {
      const updatedRole = {
        ...mockAdminRole,
        displayName: 'Super Administrator',
        description: 'Updated description',
      };
      (baseClient.patch as jest.Mock).mockResolvedValueOnce(updatedRole);

      const result = await updateRole('admin', updateData);

      expect(result.success).toBe(true);
      expect(result.role).toEqual(updatedRole);
      expect(result.error).toBeUndefined();
      expect(baseClient.patch).toHaveBeenCalledWith(
        '/api/rbac/roles/admin',
        updateData,
      );
    });

    it('should successfully update only displayName', async () => {
      const partialUpdate = { displayName: 'Super Admin' };
      const updatedRole = { ...mockAdminRole, displayName: 'Super Admin' };
      (baseClient.patch as jest.Mock).mockResolvedValueOnce(updatedRole);

      const result = await updateRole('admin', partialUpdate);

      expect(result.success).toBe(true);
      expect(result.role).toEqual(updatedRole);
      expect(baseClient.patch).toHaveBeenCalledWith(
        '/api/rbac/roles/admin',
        partialUpdate,
      );
    });

    it('should successfully update only description', async () => {
      const partialUpdate = { description: 'New description' };
      const updatedRole = { ...mockAdminRole, description: 'New description' };
      (baseClient.patch as jest.Mock).mockResolvedValueOnce(updatedRole);

      const result = await updateRole('admin', partialUpdate);

      expect(result.success).toBe(true);
      expect(result.role).toEqual(updatedRole);
      expect(baseClient.patch).toHaveBeenCalledWith(
        '/api/rbac/roles/admin',
        partialUpdate,
      );
    });

    it('should successfully update permissions', async () => {
      const permissionUpdate = {
        permissions: [
          { entity: 'users', operations: ['read', 'list'] },
        ] as Permission[],
      };
      const updatedRole = {
        ...mockUserRole,
        permissions: permissionUpdate.permissions,
      };
      (baseClient.patch as jest.Mock).mockResolvedValueOnce(updatedRole);

      const result = await updateRole('user', permissionUpdate);

      expect(result.success).toBe(true);
      expect(result.role).toEqual(updatedRole);
      expect(baseClient.patch).toHaveBeenCalledWith(
        '/api/rbac/roles/user',
        permissionUpdate,
      );
    });

    it('should successfully update all fields at once', async () => {
      const fullUpdate = {
        displayName: 'Updated Admin',
        description: 'Updated description',
        permissions: [
          { entity: 'users', operations: ['read'] },
        ] as Permission[],
      };
      const updatedRole = {
        ...mockAdminRole,
        ...fullUpdate,
      };
      (baseClient.patch as jest.Mock).mockResolvedValueOnce(updatedRole);

      const result = await updateRole('admin', fullUpdate);

      expect(result.success).toBe(true);
      expect(result.role).toEqual(updatedRole);
      expect(baseClient.patch).toHaveBeenCalledWith(
        '/api/rbac/roles/admin',
        fullUpdate,
      );
    });

    it('should return error when role not found', async () => {
      const apiError = new baseClient.ApiError(
        'Role not found',
        404,
        'NOT_FOUND',
      );
      (baseClient.patch as jest.Mock).mockRejectedValueOnce(apiError);

      const result = await updateRole('nonexistent', updateData);

      expect(result.success).toBe(false);
      expect(result.role).toBeUndefined();
      expect(result.error).toBe('Role not found');
    });

    it('should return error when trying to remove last admin permissions', async () => {
      const apiError = new baseClient.ApiError(
        'Cannot remove admin RBAC permissions: this would leave no administrators',
        403,
        'FORBIDDEN',
      );
      (baseClient.patch as jest.Mock).mockRejectedValueOnce(apiError);

      const result = await updateRole('admin', {
        permissions: [{ entity: 'users', operations: ['read'] }],
      });

      expect(result.success).toBe(false);
      expect(result.role).toBeUndefined();
      expect(result.error).toBe(
        'Cannot remove admin RBAC permissions: this would leave no administrators',
      );
    });

    it('should return error when API request fails with validation error', async () => {
      const apiError = new baseClient.ApiError(
        'Invalid permissions format',
        400,
        'VALIDATION_ERROR',
      );
      (baseClient.patch as jest.Mock).mockRejectedValueOnce(apiError);

      const result = await updateRole('admin', updateData);

      expect(result.success).toBe(false);
      expect(result.role).toBeUndefined();
      expect(result.error).toBe('Invalid permissions format');
    });

    it('should return error when API request fails with generic Error', async () => {
      const error = new Error('Network error');
      (baseClient.patch as jest.Mock).mockRejectedValueOnce(error);

      const result = await updateRole('admin', updateData);

      expect(result.success).toBe(false);
      expect(result.role).toBeUndefined();
      expect(result.error).toBe('Network error');
    });

    it('should return default error message for unknown errors', async () => {
      (baseClient.patch as jest.Mock).mockRejectedValueOnce('Unknown error');

      const result = await updateRole('admin', updateData);

      expect(result.success).toBe(false);
      expect(result.role).toBeUndefined();
      expect(result.error).toBe('Failed to update role');
    });

    it('should handle empty update data', async () => {
      const emptyUpdate = {};
      (baseClient.patch as jest.Mock).mockResolvedValueOnce(mockAdminRole);

      const result = await updateRole('admin', emptyUpdate);

      expect(result.success).toBe(true);
      expect(result.role).toEqual(mockAdminRole);
      expect(baseClient.patch).toHaveBeenCalledWith(
        '/api/rbac/roles/admin',
        {},
      );
    });
  });
});
