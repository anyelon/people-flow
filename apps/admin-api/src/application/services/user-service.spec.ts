import { UserService } from './user-service';
import { UserRepository } from '../../domain/repositories/user-repository.interface';
import { Email } from '../../domain/value-objects/email.vo';
import { User } from '../../domain/entities/user.entity';

describe('UserService', () => {
  let userService: UserService;
  let mockUserRepository: jest.Mocked<UserRepository>;

  beforeEach(() => {
    mockUserRepository = {
      create: jest.fn(),
      findByFirebaseUID: jest.fn(),
      findByEmail: jest.fn(),
      update: jest.fn(),
      findAll: jest.fn(),
      exists: jest.fn(),
      delete: jest.fn(),
    } as jest.Mocked<UserRepository>;

    userService = new UserService(mockUserRepository);
  });

  describe('createProfile', () => {
    const validProfileData = {
      firebaseUID: 'firebase-uid-123',
      email: 'test@example.com',
      firstName: 'John',
      lastName: 'Doe',
      role: 'user',
    };

    it('should successfully create user profile', async () => {
      const emailResult = Email.create(validProfileData.email);
      if (!emailResult.success) {
        throw new Error('Test setup failed: Invalid email');
      }

      const userResult = User.create({
        firebaseUID: validProfileData.firebaseUID,
        email: emailResult.data,
        firstName: validProfileData.firstName,
        lastName: validProfileData.lastName,
        role: validProfileData.role,
      });

      if (!userResult.success) {
        throw new Error('Test setup failed: Invalid user');
      }

      mockUserRepository.create.mockResolvedValue({
        success: true,
        data: userResult.data,
      });

      const result = await userService.createProfile(validProfileData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firebaseUid).toBe(validProfileData.firebaseUID);
        expect(result.data.email).toBe(validProfileData.email);
        expect(result.data.firstName).toBe(validProfileData.firstName);
        expect(result.data.lastName).toBe(validProfileData.lastName);
        expect(result.data.role).toBe(validProfileData.role);
        expect(result.data.status).toBe('active');
      }

      expect(mockUserRepository.create).toHaveBeenCalled();
    });

    it('should return error if email is invalid', async () => {
      const invalidData = {
        ...validProfileData,
        email: 'invalid-email',
      };

      const result = await userService.createProfile(invalidData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('email');
      }

      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it('should return error if firebaseUID is empty', async () => {
      const invalidData = {
        ...validProfileData,
        firebaseUID: '',
      };

      const result = await userService.createProfile(invalidData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('firebaseUID');
      }

      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it('should return error if firstName is empty', async () => {
      const invalidData = {
        ...validProfileData,
        firstName: '',
      };

      const result = await userService.createProfile(invalidData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('First name');
      }

      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it('should return error if lastName is empty', async () => {
      const invalidData = {
        ...validProfileData,
        lastName: '',
      };

      const result = await userService.createProfile(invalidData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Last name');
      }

      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it('should return error if role is empty', async () => {
      const invalidData = {
        ...validProfileData,
        role: '',
      };

      const result = await userService.createProfile(invalidData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('role');
      }

      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it('should return error if firstName exceeds 50 characters', async () => {
      const invalidData = {
        ...validProfileData,
        firstName: 'a'.repeat(51),
      };

      const result = await userService.createProfile(invalidData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('50 characters');
      }

      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it('should return error if lastName exceeds 50 characters', async () => {
      const invalidData = {
        ...validProfileData,
        lastName: 'a'.repeat(51),
      };

      const result = await userService.createProfile(invalidData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('50 characters');
      }

      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it('should return error if repository creation fails', async () => {
      const repoError = new Error('Database connection failed');
      mockUserRepository.create.mockResolvedValue({
        success: false,
        error: repoError,
      });

      const result = await userService.createProfile(validProfileData);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Database connection failed');
      }

      expect(mockUserRepository.create).toHaveBeenCalled();
    });

    it('should trim whitespace from names', async () => {
      const dataWithWhitespace = {
        ...validProfileData,
        firstName: '  John  ',
        lastName: '  Doe  ',
      };

      const emailResult = Email.create(dataWithWhitespace.email);
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: dataWithWhitespace.firebaseUID,
        email: emailResult.data,
        firstName: 'John',
        lastName: 'Doe',
        role: dataWithWhitespace.role,
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      mockUserRepository.create.mockResolvedValue({
        success: true,
        data: userResult.data,
      });

      const result = await userService.createProfile(dataWithWhitespace);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
      }
    });

    it('should set default status to active', async () => {
      const emailResult = Email.create(validProfileData.email);
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: validProfileData.firebaseUID,
        email: emailResult.data,
        firstName: validProfileData.firstName,
        lastName: validProfileData.lastName,
        role: validProfileData.role,
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      mockUserRepository.create.mockResolvedValue({
        success: true,
        data: userResult.data,
      });

      const result = await userService.createProfile(validProfileData);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe('active');
      }
    });
  });

  describe('listUsers', () => {
    it('should return paginated list of users', async () => {
      const emailResult = Email.create('test@example.com');
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-1',
        email: emailResult.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      mockUserRepository.findAll.mockResolvedValue({
        success: true,
        data: {
          data: [userResult.data],
          total: 1,
          page: 1,
          limit: 20,
          totalPages: 1,
        },
      });

      const result = await userService.listUsers({ page: 1, pageSize: 20 });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.data).toHaveLength(1);
        expect(result.data.page).toBe(1);
        expect(result.data.pageSize).toBe(20);
      }
    });

    it('should return error when repository fails', async () => {
      mockUserRepository.findAll.mockResolvedValue({
        success: false,
        error: new Error('Database error'),
      });

      const result = await userService.listUsers({ page: 1, pageSize: 20 });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Database error');
      }
    });
  });

  describe('getUserById', () => {
    it('should return user by ID', async () => {
      const emailResult = Email.create('test@example.com');
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-1',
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

      const result = await userService.getUserById('user-id-123');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firstName).toBe('John');
      }
    });

    it('should return error when user not found', async () => {
      mockUserRepository.findByFirebaseUID.mockResolvedValue({
        success: true,
        data: null,
      });

      const result = await userService.getUserById('nonexistent-id');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('not found');
      }
    });
  });

  describe('updateUserProfile', () => {
    it('should update user profile successfully', async () => {
      const emailResult = Email.create('test@example.com');
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-1',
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

      const updatedUser = userResult.data.updateProfile({ firstName: 'Jane' });
      if (!updatedUser.success) {
        throw new Error('Test setup failed');
      }

      mockUserRepository.update.mockResolvedValue({
        success: true,
        data: updatedUser.data,
      });

      const result = await userService.updateUserProfile('user-id-123', {
        firstName: 'Jane',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firstName).toBe('Jane');
      }
    });

    it('should return error when user not found', async () => {
      mockUserRepository.findByFirebaseUID.mockResolvedValue({
        success: true,
        data: null,
      });

      const result = await userService.updateUserProfile('nonexistent-id', {
        firstName: 'Jane',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('not found');
      }
    });
  });

  describe('deleteUser', () => {
    it('should soft delete user successfully', async () => {
      const emailResult = Email.create('test@example.com');
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-1',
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

      const deletedUser = userResult.data.softDelete();
      if (!deletedUser.success) {
        throw new Error('Test setup failed');
      }

      mockUserRepository.update.mockResolvedValue({
        success: true,
        data: deletedUser.data,
      });

      const result = await userService.deleteUser('user-id-123');

      expect(result.success).toBe(true);
    });

    it('should return error when user not found', async () => {
      mockUserRepository.findByFirebaseUID.mockResolvedValue({
        success: true,
        data: null,
      });

      const result = await userService.deleteUser('nonexistent-id');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('not found');
      }
    });
  });
});
