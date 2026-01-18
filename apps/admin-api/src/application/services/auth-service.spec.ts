import { Auth, UserRecord } from 'firebase-admin/auth';
import { AuthService } from './auth-service';
import { UserRepository } from '../../domain/repositories/user-repository.interface';
import { SignUpRequest } from '../dtos/sign-up.dto';
import { Email } from '../../domain/value-objects/email.vo';
import { User } from '../../domain/entities/user.entity';

// Partial UserRecord for testing (only the properties we use)
type PartialUserRecord = Pick<UserRecord, 'uid' | 'email'>;

describe('AuthService', () => {
  let authService: AuthService;
  let mockFirebaseAuth: jest.Mocked<Auth>;
  let mockUserRepository: jest.Mocked<UserRepository>;
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    // Save original environment and clear emulator settings
    // Tests use mocked Admin SDK, not REST API
    originalEnv = process.env;
    process.env = { ...originalEnv };
    delete process.env.FIREBASE_AUTH_EMULATOR_HOST;
    delete process.env.FIREBASE_API_KEY;

    mockFirebaseAuth = {
      createUser: jest.fn(),
      getUserByEmail: jest.fn(),
      verifySessionCookie: jest.fn(),
      revokeRefreshTokens: jest.fn(),
    } as unknown as jest.Mocked<Auth>;

    mockUserRepository = {
      create: jest.fn(),
      findByFirebaseUID: jest.fn(),
      findByEmail: jest.fn(),
      update: jest.fn(),
      findAll: jest.fn(),
      exists: jest.fn(),
      delete: jest.fn(),
    } as jest.Mocked<UserRepository>;

    authService = new AuthService(mockFirebaseAuth, mockUserRepository);
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
  });

  describe('signUp', () => {
    const validRequest: SignUpRequest = {
      email: 'test@example.com',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe',
    };

    it('should successfully create Firebase user and MongoDB profile', async () => {
      const firebaseUID = 'firebase-uid-123';

      mockFirebaseAuth.createUser.mockResolvedValue({
        uid: firebaseUID,
        email: validRequest.email,
      } as PartialUserRecord as UserRecord);

      const emailResult = Email.create(validRequest.email);
      if (!emailResult.success) {
        throw new Error('Test setup failed: Invalid email');
      }

      const userResult = User.create({
        firebaseUID,
        email: emailResult.data,
        firstName: validRequest.firstName,
        lastName: validRequest.lastName,
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('Test setup failed: Invalid user');
      }

      mockUserRepository.create.mockResolvedValue({
        success: true,
        data: userResult.data,
      });

      const result = await authService.signUp(validRequest);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe(validRequest.email);
        expect(result.data.firstName).toBe(validRequest.firstName);
        expect(result.data.lastName).toBe(validRequest.lastName);
        expect(result.data.firebaseUid).toBe(firebaseUID);
        expect(result.data.role).toBe('user');
        expect(result.data.status).toBe('active');
      }

      expect(mockFirebaseAuth.createUser).toHaveBeenCalledWith({
        email: validRequest.email,
        password: validRequest.password,
        emailVerified: false,
      });

      expect(mockUserRepository.create).toHaveBeenCalled();
    });

    it('should return error if email validation fails', async () => {
      const invalidRequest: SignUpRequest = {
        ...validRequest,
        email: 'invalid-email',
      };

      const result = await authService.signUp(invalidRequest);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('email');
      }

      expect(mockFirebaseAuth.createUser).not.toHaveBeenCalled();
      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it('should return error if first name is empty', async () => {
      const invalidRequest: SignUpRequest = {
        ...validRequest,
        firstName: '',
      };

      const result = await authService.signUp(invalidRequest);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('firstName');
      }

      expect(mockFirebaseAuth.createUser).not.toHaveBeenCalled();
    });

    it('should return error if last name is empty', async () => {
      const invalidRequest: SignUpRequest = {
        ...validRequest,
        lastName: '',
      };

      const result = await authService.signUp(invalidRequest);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('lastName');
      }

      expect(mockFirebaseAuth.createUser).not.toHaveBeenCalled();
    });

    it('should return error if Firebase user creation fails', async () => {
      const firebaseError = new Error('Email already exists');
      mockFirebaseAuth.createUser.mockRejectedValue(firebaseError);

      const result = await authService.signUp(validRequest);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Email already exists');
      }

      expect(mockFirebaseAuth.createUser).toHaveBeenCalled();
      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it('should return error if MongoDB profile creation fails', async () => {
      const firebaseUID = 'firebase-uid-123';

      mockFirebaseAuth.createUser.mockResolvedValue({
        uid: firebaseUID,
        email: validRequest.email,
      } as PartialUserRecord as UserRecord);

      const mongoError = new Error('Database connection failed');
      mockUserRepository.create.mockResolvedValue({
        success: false,
        error: mongoError,
      });

      const result = await authService.signUp(validRequest);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Database connection failed');
      }

      expect(mockFirebaseAuth.createUser).toHaveBeenCalled();
      expect(mockUserRepository.create).toHaveBeenCalled();
    });

    it('should assign default role "user" to new accounts', async () => {
      const firebaseUID = 'firebase-uid-123';

      mockFirebaseAuth.createUser.mockResolvedValue({
        uid: firebaseUID,
        email: validRequest.email,
      } as PartialUserRecord as UserRecord);

      const emailResult = Email.create(validRequest.email);
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID,
        email: emailResult.data,
        firstName: validRequest.firstName,
        lastName: validRequest.lastName,
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      mockUserRepository.create.mockResolvedValue({
        success: true,
        data: userResult.data,
      });

      const result = await authService.signUp(validRequest);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.role).toBe('user');
      }
    });
  });

  describe('signIn', () => {
    const validCredentials = {
      email: 'test@example.com',
      password: 'Password123!',
    };

    const mockFirebaseUser = {
      uid: 'firebase-uid-123',
      email: 'test@example.com',
    };

    beforeEach(() => {
      // Reset fetch mock
      global.fetch = jest.fn();
    });

    it('should return error for invalid email format', async () => {
      const result = await authService.signIn({
        email: 'invalid-email',
        password: 'password123',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('email');
      }
    });

    it('should return error for empty password', async () => {
      const result = await authService.signIn({
        email: 'test@example.com',
        password: '',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Password');
      }
    });

    it('should return error when Firebase authentication fails', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: {
            message: 'INVALID_PASSWORD',
          },
        }),
      });

      const result = await authService.signIn(validCredentials);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid email or password');
      }
    });

    it('should return error when user profile not found in MongoDB', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          idToken: 'mock-id-token',
          localId: mockFirebaseUser.uid,
          email: mockFirebaseUser.email,
        }),
      });

      mockUserRepository.findByFirebaseUID.mockResolvedValue({
        success: true,
        data: null,
      });

      const result = await authService.signIn(validCredentials);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('User profile not found');
      }
    });

    it('should successfully sign in and return session cookie', async () => {
      const mockIdToken = 'mock-id-token';
      const mockSessionCookie = 'mock-session-cookie';

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          idToken: mockIdToken,
          localId: mockFirebaseUser.uid,
          email: mockFirebaseUser.email,
        }),
      });

      const emailResult = Email.create(validCredentials.email);
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: mockFirebaseUser.uid,
        email: emailResult.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      mockUserRepository.findByFirebaseUID.mockResolvedValue({
        success: true,
        data: userResult.data,
      });

      mockFirebaseAuth.createSessionCookie = jest
        .fn()
        .mockResolvedValue(mockSessionCookie);

      const result = await authService.signIn(validCredentials);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.sessionCookie).toBe(mockSessionCookie);
        expect(result.data.user.email).toBe(validCredentials.email);
        expect(result.data.user.firebaseUid).toBe(mockFirebaseUser.uid);
      }
    });

    it('should log successful sign-in event', async () => {
      const mockIdToken = 'mock-id-token';
      const mockSessionCookie = 'mock-session-cookie';
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          idToken: mockIdToken,
          localId: mockFirebaseUser.uid,
          email: mockFirebaseUser.email,
        }),
      });

      const emailResult = Email.create(validCredentials.email);
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: mockFirebaseUser.uid,
        email: emailResult.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      mockUserRepository.findByFirebaseUID.mockResolvedValue({
        success: true,
        data: userResult.data,
      });

      mockFirebaseAuth.createSessionCookie = jest
        .fn()
        .mockResolvedValue(mockSessionCookie);

      await authService.signIn(validCredentials);

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[AuthService] Sign-in successful'),
        expect.objectContaining({ email: validCredentials.email }),
      );

      consoleSpy.mockRestore();
    });

    it('should log failed sign-in attempt', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: {
            message: 'INVALID_PASSWORD',
          },
        }),
      });

      await authService.signIn(validCredentials);

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[AuthService] Sign-in failed'),
        expect.objectContaining({ email: validCredentials.email }),
      );

      consoleSpy.mockRestore();
    });
  });

  describe('getSession', () => {
    it('should return user profile for valid session', async () => {
      const mockSessionCookie = 'valid-session-cookie';
      const firebaseUID = 'firebase-uid-123';

      mockFirebaseAuth.verifySessionCookie = jest.fn().mockResolvedValue({
        uid: firebaseUID,
        email: 'test@example.com',
      });

      const emailResult = Email.create('test@example.com');
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID,
        email: emailResult.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      mockUserRepository.findByFirebaseUID.mockResolvedValue({
        success: true,
        data: userResult.data,
      });

      const result = await authService.getSession(mockSessionCookie);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firebaseUid).toBe(firebaseUID);
        expect(result.data.email).toBe('test@example.com');
      }
    });

    it('should return error for invalid session cookie', async () => {
      mockFirebaseAuth.verifySessionCookie = jest
        .fn()
        .mockRejectedValue(new Error('Session expired'));

      const result = await authService.getSession('invalid-cookie');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Invalid or expired session');
      }
    });
  });

  describe('signOut', () => {
    it('should successfully sign out user and revoke refresh tokens', async () => {
      const mockSessionCookie = 'valid-session-cookie';
      const firebaseUID = 'firebase-uid-123';

      mockFirebaseAuth.verifySessionCookie = jest.fn().mockResolvedValue({
        uid: firebaseUID,
        email: 'test@example.com',
      });

      mockFirebaseAuth.revokeRefreshTokens = jest.fn().mockResolvedValue();

      const result = await authService.signOut(mockSessionCookie);

      expect(result.success).toBe(true);
      expect(mockFirebaseAuth.verifySessionCookie).toHaveBeenCalledWith(
        mockSessionCookie,
        false, // Don't check if revoked since we're about to revoke
      );
      expect(mockFirebaseAuth.revokeRefreshTokens).toHaveBeenCalledWith(
        firebaseUID,
      );
    });

    it('should return success even if session cookie is invalid', async () => {
      mockFirebaseAuth.verifySessionCookie = jest
        .fn()
        .mockRejectedValue(new Error('Invalid session cookie'));

      const result = await authService.signOut('invalid-cookie');

      // Sign-out should succeed even if cookie is invalid
      // The cookie will be cleared client-side anyway
      expect(result.success).toBe(true);
      expect(mockFirebaseAuth.revokeRefreshTokens).not.toHaveBeenCalled();
    });

    it('should return success even if revokeRefreshTokens fails', async () => {
      const mockSessionCookie = 'valid-session-cookie';
      const firebaseUID = 'firebase-uid-123';

      mockFirebaseAuth.verifySessionCookie = jest.fn().mockResolvedValue({
        uid: firebaseUID,
        email: 'test@example.com',
      });

      mockFirebaseAuth.revokeRefreshTokens = jest
        .fn()
        .mockRejectedValue(new Error('Firebase error'));

      const result = await authService.signOut(mockSessionCookie);

      // Sign-out should succeed even if revocation fails
      // This ensures users can always sign out from the UI
      expect(result.success).toBe(true);
      expect(mockFirebaseAuth.verifySessionCookie).toHaveBeenCalled();
      expect(mockFirebaseAuth.revokeRefreshTokens).toHaveBeenCalledWith(
        firebaseUID,
      );
    });

    it('should log successful sign-out', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      const mockSessionCookie = 'valid-session-cookie';
      const firebaseUID = 'firebase-uid-123';

      mockFirebaseAuth.verifySessionCookie = jest.fn().mockResolvedValue({
        uid: firebaseUID,
        email: 'test@example.com',
      });

      mockFirebaseAuth.revokeRefreshTokens = jest.fn().mockResolvedValue();

      await authService.signOut(mockSessionCookie);

      expect(consoleSpy).toHaveBeenCalledWith(
        '[AuthService] Sign-out successful',
        expect.objectContaining({
          userId: firebaseUID,
          timestamp: expect.any(String),
        }),
      );

      consoleSpy.mockRestore();
    });
  });
});
