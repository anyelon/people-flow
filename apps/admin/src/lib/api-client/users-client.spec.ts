import { getProfile, updateProfile, UpdateProfileData } from './users-client';
import * as baseClient from './base-client';
import type { UserProfile } from './auth-client';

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

describe('users-client', () => {
  const mockUser: UserProfile = {
    id: 'user-123',
    firebaseUid: 'firebase-123',
    email: 'john.doe@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'user',
    status: 'active',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getProfile', () => {
    it('should successfully retrieve user profile', async () => {
      (baseClient.get as jest.Mock).mockResolvedValueOnce(mockUser);

      const result = await getProfile();

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(result.error).toBeUndefined();
      expect(baseClient.get).toHaveBeenCalledWith('/api/users/me');
    });

    it('should return error when API request fails with ApiError', async () => {
      const apiError = new baseClient.ApiError(
        'Unauthorized',
        401,
        'UNAUTHORIZED',
      );
      (baseClient.get as jest.Mock).mockRejectedValueOnce(apiError);

      const result = await getProfile();

      expect(result.success).toBe(false);
      expect(result.user).toBeUndefined();
      expect(result.error).toBe('Unauthorized');
    });

    it('should return error when API request fails with generic Error', async () => {
      const error = new Error('Network error');
      (baseClient.get as jest.Mock).mockRejectedValueOnce(error);

      const result = await getProfile();

      expect(result.success).toBe(false);
      expect(result.user).toBeUndefined();
      expect(result.error).toBe('Network error');
    });

    it('should return default error message for unknown errors', async () => {
      (baseClient.get as jest.Mock).mockRejectedValueOnce('Unknown error');

      const result = await getProfile();

      expect(result.success).toBe(false);
      expect(result.user).toBeUndefined();
      expect(result.error).toBe('Failed to load profile');
    });
  });

  describe('updateProfile', () => {
    const updateData: UpdateProfileData = {
      firstName: 'Jane',
      lastName: 'Smith',
    };

    it('should successfully update user profile with both firstName and lastName', async () => {
      const updatedUser = {
        ...mockUser,
        firstName: 'Jane',
        lastName: 'Smith',
      };
      (baseClient.patch as jest.Mock).mockResolvedValueOnce(updatedUser);

      const result = await updateProfile(updateData);

      expect(result.success).toBe(true);
      expect(result.user).toEqual(updatedUser);
      expect(result.error).toBeUndefined();
      expect(baseClient.patch).toHaveBeenCalledWith(
        '/api/users/me',
        updateData,
      );
    });

    it('should successfully update only firstName', async () => {
      const partialUpdate = { firstName: 'Jane' };
      const updatedUser = { ...mockUser, firstName: 'Jane' };
      (baseClient.patch as jest.Mock).mockResolvedValueOnce(updatedUser);

      const result = await updateProfile(partialUpdate);

      expect(result.success).toBe(true);
      expect(result.user).toEqual(updatedUser);
      expect(baseClient.patch).toHaveBeenCalledWith(
        '/api/users/me',
        partialUpdate,
      );
    });

    it('should successfully update only lastName', async () => {
      const partialUpdate = { lastName: 'Smith' };
      const updatedUser = { ...mockUser, lastName: 'Smith' };
      (baseClient.patch as jest.Mock).mockResolvedValueOnce(updatedUser);

      const result = await updateProfile(partialUpdate);

      expect(result.success).toBe(true);
      expect(result.user).toEqual(updatedUser);
      expect(baseClient.patch).toHaveBeenCalledWith(
        '/api/users/me',
        partialUpdate,
      );
    });

    it('should return error when API request fails with ApiError', async () => {
      const apiError = new baseClient.ApiError(
        'First name is required',
        400,
        'VALIDATION_ERROR',
      );
      (baseClient.patch as jest.Mock).mockRejectedValueOnce(apiError);

      const result = await updateProfile(updateData);

      expect(result.success).toBe(false);
      expect(result.user).toBeUndefined();
      expect(result.error).toBe('First name is required');
    });

    it('should return error when API request fails with generic Error', async () => {
      const error = new Error('Network timeout');
      (baseClient.patch as jest.Mock).mockRejectedValueOnce(error);

      const result = await updateProfile(updateData);

      expect(result.success).toBe(false);
      expect(result.user).toBeUndefined();
      expect(result.error).toBe('Network timeout');
    });

    it('should return default error message for unknown errors', async () => {
      (baseClient.patch as jest.Mock).mockRejectedValueOnce('Unknown error');

      const result = await updateProfile(updateData);

      expect(result.success).toBe(false);
      expect(result.user).toBeUndefined();
      expect(result.error).toBe('Failed to update profile');
    });

    it('should handle empty update data', async () => {
      const emptyUpdate = {};
      (baseClient.patch as jest.Mock).mockResolvedValueOnce(mockUser);

      const result = await updateProfile(emptyUpdate);

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(baseClient.patch).toHaveBeenCalledWith('/api/users/me', {});
    });
  });
});
