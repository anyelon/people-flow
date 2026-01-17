import { authClient } from './auth-client';

const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;

describe('authClient', () => {
  const API_BASE_URL = 'http://localhost:3002/api';

  describe('signUp', () => {
    const validSignUpData = {
      email: 'test@example.com',
      password: 'Password123!',
      firstName: 'Test',
      lastName: 'User',
    };

    test('successfully creates account and returns user data', async () => {
      const mockResponse = {
        success: true,
        data: {
          user: {
            id: 'user-123',
            email: 'test@example.com',
            firstName: 'Test',
            lastName: 'User',
            role: 'user',
          },
          sessionToken: 'mock-session-token',
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await authClient.signUp(validSignUpData);

      expect(mockFetch).toHaveBeenCalledWith(`${API_BASE_URL}/auth/sign-up`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validSignUpData),
        credentials: 'include',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.user.email).toBe('test@example.com');
      }
    });

    test('returns validation error for invalid data', async () => {
      const mockResponse = {
        error: {
          message: 'Password must be at least 8 characters',
          code: 'VALIDATION_ERROR',
          statusCode: 400,
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => mockResponse,
      } as Response);

      const result = await authClient.signUp({
        ...validSignUpData,
        password: 'short',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe(
          'Password must be at least 8 characters',
        );
        expect(result.error.code).toBe('VALIDATION_ERROR');
      }
    });

    test('returns error for duplicate email', async () => {
      const mockResponse = {
        error: {
          message: 'Email already registered',
          code: 'CONFLICT',
          statusCode: 409,
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => mockResponse,
      } as Response);

      const result = await authClient.signUp(validSignUpData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Email already registered');
        expect(result.error.code).toBe('CONFLICT');
      }
    });

    test('handles network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await authClient.signUp(validSignUpData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Network error');
        expect(result.error.code).toBe('NETWORK_ERROR');
      }
    });
  });

  describe('signIn', () => {
    const validCredentials = {
      email: 'test@example.com',
      password: 'Password123!',
    };

    test('successfully signs in and returns user data', async () => {
      const mockResponse = {
        success: true,
        data: {
          user: {
            id: 'user-123',
            email: 'test@example.com',
            firstName: 'Test',
            lastName: 'User',
            role: 'user',
          },
          sessionToken: 'mock-session-token',
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await authClient.signIn(validCredentials);

      expect(mockFetch).toHaveBeenCalledWith(`${API_BASE_URL}/auth/sign-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validCredentials),
        credentials: 'include',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.user.email).toBe('test@example.com');
      }
    });

    test('returns error for invalid credentials', async () => {
      const mockResponse = {
        error: {
          message: 'Invalid email or password',
          code: 'UNAUTHORIZED',
          statusCode: 401,
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => mockResponse,
      } as Response);

      const result = await authClient.signIn(validCredentials);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Invalid email or password');
        expect(result.error.code).toBe('UNAUTHORIZED');
      }
    });
  });

  describe('signOut', () => {
    test('successfully signs out', async () => {
      const mockResponse = {
        success: true,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await authClient.signOut();

      expect(mockFetch).toHaveBeenCalledWith(`${API_BASE_URL}/auth/sign-out`, {
        method: 'POST',
        credentials: 'include',
      });

      expect(result.success).toBe(true);
    });

    test('handles sign-out error', async () => {
      const mockResponse = {
        error: {
          message: 'Session not found',
          code: 'UNAUTHORIZED',
          statusCode: 401,
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => mockResponse,
      } as Response);

      const result = await authClient.signOut();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Session not found');
      }
    });
  });

  describe('getProfile', () => {
    test('successfully retrieves user profile', async () => {
      const mockResponse = {
        success: true,
        data: {
          id: 'user-123',
          email: 'test@example.com',
          firstName: 'Test',
          lastName: 'User',
          role: 'user',
          createdAt: '2024-01-01T00:00:00.000Z',
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await authClient.getProfile();

      expect(mockFetch).toHaveBeenCalledWith(`${API_BASE_URL}/users/me`, {
        method: 'GET',
        credentials: 'include',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
      }
    });

    test('returns error when not authenticated', async () => {
      const mockResponse = {
        error: {
          message: 'Unauthorized',
          code: 'UNAUTHORIZED',
          statusCode: 401,
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => mockResponse,
      } as Response);

      const result = await authClient.getProfile();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('UNAUTHORIZED');
      }
    });
  });
});
