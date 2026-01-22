/**
 * Unit tests for Server Actions
 *
 * These tests verify the business logic of Server Actions without
 * requiring actual Next.js server environment or real HTTP calls.
 */

import { cookies } from 'next/headers';
import { getProfileServerSide, updateProfileAction } from './profile-actions';

// Mock Next.js cookies
jest.mock('next/headers', () => ({
  cookies: jest.fn(),
}));

// Store original fetch and env variables
const originalFetch = global.fetch;
const originalEnv = process.env;

describe('profile-actions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset fetch mock before each test
    global.fetch = jest.fn();
    // Set up environment variables for tests
    process.env.NEXT_PUBLIC_API_URL = 'http://localhost:3001';
    process.env.APP_ENV = 'local';
  });

  afterEach(() => {
    // Restore environment variables
    process.env = originalEnv;
  });

  afterAll(() => {
    // Restore original fetch and environment
    global.fetch = originalFetch;
    process.env = originalEnv;
  });

  describe('getProfileServerSide', () => {
    it('should return error when session cookie is missing', async () => {
      // Arrange
      (cookies as jest.Mock).mockResolvedValue({
        get: jest.fn().mockReturnValue(undefined),
      });

      // Act
      const result = await getProfileServerSide();

      // Assert
      expect(result).toEqual({
        success: false,
        error: 'Not authenticated',
      });
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should fetch profile successfully with valid session', async () => {
      // Arrange
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        status: 'active',
      };

      (cookies as jest.Mock).mockResolvedValue({
        get: jest.fn().mockReturnValue({ value: 'session-token-123' }),
      });

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockUser),
      });

      // Act
      const result = await getProfileServerSide();

      // Assert
      expect(result).toEqual({
        success: true,
        user: mockUser,
      });
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/users/me',
        {
          method: 'GET',
          headers: {
            Cookie: 'session=session-token-123',
          },
          cache: 'no-store',
        },
      );
    });

    it('should handle API error responses', async () => {
      // Arrange
      (cookies as jest.Mock).mockResolvedValue({
        get: jest.fn().mockReturnValue({ value: 'session-token-123' }),
      });

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 404,
        json: jest.fn().mockResolvedValue({
          error: { message: 'User not found' },
        }),
      });

      // Act
      const result = await getProfileServerSide();

      // Assert
      expect(result).toEqual({
        success: false,
        error: 'User not found',
      });
    });

    it('should handle malformed API error responses', async () => {
      // Arrange
      (cookies as jest.Mock).mockResolvedValue({
        get: jest.fn().mockReturnValue({ value: 'session-token-123' }),
      });

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        json: jest.fn().mockRejectedValue(new Error('Invalid JSON')),
      });

      // Act
      const result = await getProfileServerSide();

      // Assert
      expect(result).toEqual({
        success: false,
        error: 'Failed to load profile',
      });
    });

    it('should handle network errors', async () => {
      // Arrange
      (cookies as jest.Mock).mockResolvedValue({
        get: jest.fn().mockReturnValue({ value: 'session-token-123' }),
      });

      (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

      // Act
      const result = await getProfileServerSide();

      // Assert
      expect(result).toEqual({
        success: false,
        error: 'Network error',
      });
    });
  });

  describe('updateProfileAction', () => {
    it('should return error when session cookie is missing', async () => {
      // Arrange
      (cookies as jest.Mock).mockResolvedValue({
        get: jest.fn().mockReturnValue(undefined),
      });

      // Act
      const result = await updateProfileAction({
        firstName: 'Jane',
        lastName: 'Smith',
      });

      // Assert
      expect(result).toEqual({
        success: false,
        error: 'Not authenticated',
      });
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should update profile successfully with valid data', async () => {
      // Arrange
      const mockUpdatedUser = {
        id: 'user-123',
        email: 'test@example.com',
        firstName: 'Jane',
        lastName: 'Smith',
        role: 'user',
        status: 'active',
      };

      (cookies as jest.Mock).mockResolvedValue({
        get: jest.fn().mockReturnValue({ value: 'session-token-123' }),
      });

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockUpdatedUser),
      });

      // Act
      const result = await updateProfileAction({
        firstName: 'Jane',
        lastName: 'Smith',
      });

      // Assert
      expect(result).toEqual({
        success: true,
        user: mockUpdatedUser,
      });
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/users/me',
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Cookie: 'session=session-token-123',
          },
          body: JSON.stringify({
            firstName: 'Jane',
            lastName: 'Smith',
          }),
          cache: 'no-store',
        },
      );
    });

    it('should handle partial updates (firstName only)', async () => {
      // Arrange
      const mockUpdatedUser = {
        id: 'user-123',
        email: 'test@example.com',
        firstName: 'Jane',
        lastName: 'Doe',
        role: 'user',
        status: 'active',
      };

      (cookies as jest.Mock).mockResolvedValue({
        get: jest.fn().mockReturnValue({ value: 'session-token-123' }),
      });

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockUpdatedUser),
      });

      // Act
      const result = await updateProfileAction({ firstName: 'Jane' });

      // Assert
      expect(result).toEqual({
        success: true,
        user: mockUpdatedUser,
      });
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/users/me',
        expect.objectContaining({
          body: JSON.stringify({ firstName: 'Jane' }),
        }),
      );
    });

    it('should handle API validation errors', async () => {
      // Arrange
      (cookies as jest.Mock).mockResolvedValue({
        get: jest.fn().mockReturnValue({ value: 'session-token-123' }),
      });

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 400,
        json: jest.fn().mockResolvedValue({
          error: { message: 'Invalid firstName: must be 1-50 characters' },
        }),
      });

      // Act
      const result = await updateProfileAction({ firstName: '' });

      // Assert
      expect(result).toEqual({
        success: false,
        error: 'Invalid firstName: must be 1-50 characters',
      });
    });

    it('should handle network errors during update', async () => {
      // Arrange
      (cookies as jest.Mock).mockResolvedValue({
        get: jest.fn().mockReturnValue({ value: 'session-token-123' }),
      });

      (global.fetch as jest.Mock).mockRejectedValue(
        new Error('Connection timeout'),
      );

      // Act
      const result = await updateProfileAction({
        firstName: 'Jane',
        lastName: 'Smith',
      });

      // Assert
      expect(result).toEqual({
        success: false,
        error: 'Connection timeout',
      });
    });
  });
});
