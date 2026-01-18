import {
  login,
  signup,
  logout,
  getCurrentUser,
  isAuthenticated,
  clearCurrentUser,
} from './auth';
import * as authClient from './api-client/auth-client';

// Mock the API client
jest.mock('./api-client/auth-client', () => ({
  signIn: jest.fn(),
  signUp: jest.fn(),
  signOut: jest.fn(),
  getSession: jest.fn(),
  isAuthenticated: jest.fn(),
}));

describe('auth module', () => {
  const mockUser = {
    id: 'user-123',
    firebaseUid: 'firebase-123',
    email: 'test@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'user',
    status: 'active',
    createdAt: '2026-01-17T00:00:00Z',
    updatedAt: '2026-01-17T00:00:00Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should return success with user on successful sign-in', async () => {
      (authClient.signIn as jest.Mock).mockResolvedValue({
        success: true,
        user: mockUser,
      });

      const result = await login({
        email: 'test@example.com',
        password: 'Password123!',
      });

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(authClient.signIn).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'Password123!',
      });
    });

    it('should return error on invalid credentials', async () => {
      (authClient.signIn as jest.Mock).mockResolvedValue({
        success: false,
        error: 'Invalid email or password',
      });

      const result = await login({
        email: 'test@example.com',
        password: 'wrongpassword',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid email or password');
    });

    it('should return error when success but no user data', async () => {
      (authClient.signIn as jest.Mock).mockResolvedValue({
        success: true,
        user: undefined,
      });

      const result = await login({
        email: 'test@example.com',
        password: 'Password123!',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Login succeeded but no user data returned');
    });

    it('should use default error message when no error provided', async () => {
      (authClient.signIn as jest.Mock).mockResolvedValue({
        success: false,
      });

      const result = await login({
        email: 'test@example.com',
        password: 'Password123!',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Login failed');
    });
  });

  describe('signup', () => {
    it('should return success with user on successful sign-up', async () => {
      (authClient.signUp as jest.Mock).mockResolvedValue({
        success: true,
        user: mockUser,
      });

      const result = await signup({
        email: 'new@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(authClient.signUp).toHaveBeenCalledWith({
        email: 'new@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
      });
    });

    it('should return error when email already exists', async () => {
      (authClient.signUp as jest.Mock).mockResolvedValue({
        success: false,
        error: 'Email already exists',
      });

      const result = await signup({
        email: 'existing@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Email already exists');
    });

    it('should return success with warning if auto-signin fails', async () => {
      (authClient.signUp as jest.Mock).mockResolvedValue({
        success: true,
        user: mockUser,
        error: 'Account created but automatic sign-in failed.',
      });

      const result = await signup({
        email: 'new@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(result.error).toContain('sign-in failed');
    });

    it('should return error when success but no user data', async () => {
      (authClient.signUp as jest.Mock).mockResolvedValue({
        success: true,
        user: undefined,
      });

      const result = await signup({
        email: 'new@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Signup succeeded but no user data returned');
    });

    it('should use default error message when no error provided', async () => {
      (authClient.signUp as jest.Mock).mockResolvedValue({
        success: false,
      });

      const result = await signup({
        email: 'new@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('Signup failed');
    });
  });

  describe('logout', () => {
    it('should call signOut on the API client', async () => {
      (authClient.signOut as jest.Mock).mockResolvedValue(true);

      await logout();

      expect(authClient.signOut).toHaveBeenCalled();
    });
  });

  describe('getCurrentUser', () => {
    it('should return user when session is valid', async () => {
      (authClient.getSession as jest.Mock).mockResolvedValue(mockUser);

      const user = await getCurrentUser();

      expect(user).toEqual(mockUser);
      expect(authClient.getSession).toHaveBeenCalled();
    });

    it('should return null when session is invalid', async () => {
      (authClient.getSession as jest.Mock).mockResolvedValue(null);

      const user = await getCurrentUser();

      expect(user).toBeNull();
    });
  });

  describe('isAuthenticated', () => {
    it('should return true when authenticated', async () => {
      (authClient.isAuthenticated as jest.Mock).mockResolvedValue(true);

      const result = await isAuthenticated();

      expect(result).toBe(true);
      expect(authClient.isAuthenticated).toHaveBeenCalled();
    });

    it('should return false when not authenticated', async () => {
      (authClient.isAuthenticated as jest.Mock).mockResolvedValue(false);

      const result = await isAuthenticated();

      expect(result).toBe(false);
    });
  });

  describe('clearCurrentUser', () => {
    it('should call signOut (alias for logout)', async () => {
      (authClient.signOut as jest.Mock).mockResolvedValue(true);

      await clearCurrentUser();

      expect(authClient.signOut).toHaveBeenCalled();
    });
  });
});
