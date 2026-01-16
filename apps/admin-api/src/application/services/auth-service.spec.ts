import { Auth } from 'firebase-admin/auth';
import { AuthService } from './auth-service';
import { UserRepository } from '../../domain/repositories/user-repository.interface';
import { SignUpRequest } from '../dtos/sign-up.dto';
import { Email } from '../../domain/value-objects/email.vo';
import { User } from '../../domain/entities/user.entity';

describe('AuthService', () => {
  let authService: AuthService;
  let mockFirebaseAuth: jest.Mocked<Auth>;
  let mockUserRepository: jest.Mocked<UserRepository>;

  beforeEach(() => {
    mockFirebaseAuth = {
      createUser: jest.fn(),
      getUserByEmail: jest.fn(),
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
      } as any);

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
      } as any);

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
      } as any);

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
});
