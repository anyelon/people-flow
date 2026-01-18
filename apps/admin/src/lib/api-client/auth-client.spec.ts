import {
  signUp,
  signIn,
  signOut,
  getSession,
  isAuthenticated,
  UserProfile,
} from './auth-client';
import * as baseClient from './base-client';

// Mock the base client
jest.mock('./base-client', () => ({
  post: jest.fn(),
  get: jest.fn(),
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

describe('auth-client', () => {
  const mockUser: UserProfile = {
    id: 'user-123',
    firebaseUid: 'firebase-123',
    email: 'test@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'user',
    status: 'active',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('signUp', () => {
    const signUpData = {
      email: 'test@example.com',
      password: 'Password123!',
      firstName: 'John',
      lastName: 'Doe',
    };

    it('should sign up user and auto sign-in', async () => {
      (baseClient.post as jest.Mock)
        // First call: sign-up
        .mockResolvedValueOnce(mockUser)
        // Second call: sign-in
        .mockResolvedValueOnce({ user: mockUser, expiresIn: 86400000 });

      const result = await signUp(signUpData);

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(baseClient.post).toHaveBeenCalledWith(
        '/api/auth/sign-up',
        signUpData,
      );
      expect(baseClient.post).toHaveBeenCalledWith('/api/auth/sign-in', {
        email: signUpData.email,
        password: signUpData.password,
      });
    });

    it('should return error if sign-up fails', async () => {
      const apiError = new baseClient.ApiError(
        'Email already exists',
        409,
        'EMAIL_EXISTS',
      );
      (baseClient.post as jest.Mock).mockRejectedValueOnce(apiError);

      const result = await signUp(signUpData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Email already exists');
    });

    it('should return partial success if sign-in fails after sign-up', async () => {
      const apiError = new baseClient.ApiError(
        'Sign-in failed',
        401,
        'AUTH_FAILED',
      );
      (baseClient.post as jest.Mock)
        .mockResolvedValueOnce(mockUser)
        .mockRejectedValueOnce(apiError);

      const result = await signUp(signUpData);

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(result.error).toContain('automatic sign-in failed');
    });
  });

  describe('signIn', () => {
    const signInData = {
      email: 'test@example.com',
      password: 'Password123!',
    };

    it('should sign in user successfully', async () => {
      (baseClient.post as jest.Mock).mockResolvedValueOnce({
        user: mockUser,
        expiresIn: 86400000,
      });

      const result = await signIn(signInData);

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(baseClient.post).toHaveBeenCalledWith(
        '/api/auth/sign-in',
        signInData,
      );
    });

    it('should return error for invalid credentials', async () => {
      const apiError = new baseClient.ApiError(
        'Invalid email or password',
        401,
        'AUTH_FAILED',
      );
      (baseClient.post as jest.Mock).mockRejectedValueOnce(apiError);

      const result = await signIn(signInData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid email or password');
    });

    it('should handle non-ApiError errors', async () => {
      (baseClient.post as jest.Mock).mockRejectedValueOnce(
        new Error('Network error'),
      );

      const result = await signIn(signInData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Network error');
    });
  });

  describe('signOut', () => {
    it('should sign out successfully', async () => {
      (baseClient.post as jest.Mock).mockResolvedValueOnce({
        message: 'Signed out',
      });

      const result = await signOut();

      expect(result).toBe(true);
      expect(baseClient.post).toHaveBeenCalledWith('/api/auth/sign-out', {});
    });

    it('should return true even if API call fails', async () => {
      (baseClient.post as jest.Mock).mockRejectedValueOnce(
        new Error('Network error'),
      );

      const result = await signOut();

      expect(result).toBe(true);
    });
  });

  describe('getSession', () => {
    it('should return user profile for valid session', async () => {
      (baseClient.get as jest.Mock).mockResolvedValueOnce(mockUser);

      const result = await getSession();

      expect(result).toEqual(mockUser);
      expect(baseClient.get).toHaveBeenCalledWith('/api/auth/session');
    });

    it('should return null for invalid session', async () => {
      (baseClient.get as jest.Mock).mockRejectedValueOnce(
        new baseClient.ApiError('Session expired', 401, 'SESSION_INVALID'),
      );

      const result = await getSession();

      expect(result).toBeNull();
    });
  });

  describe('isAuthenticated', () => {
    it('should return true when session is valid', async () => {
      (baseClient.get as jest.Mock).mockResolvedValueOnce(mockUser);

      const result = await isAuthenticated();

      expect(result).toBe(true);
    });

    it('should return false when session is invalid', async () => {
      (baseClient.get as jest.Mock).mockRejectedValueOnce(
        new baseClient.ApiError('Not authenticated', 401, 'NOT_AUTHENTICATED'),
      );

      const result = await isAuthenticated();

      expect(result).toBe(false);
    });
  });
});
