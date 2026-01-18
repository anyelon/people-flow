import { User } from './user.entity';
import { Email } from '../value-objects/email.vo';

describe('User Entity', () => {
  describe('create', () => {
    it('should create a valid user with all required fields', () => {
      // Arrange
      const email = Email.create('john.doe@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      // Act
      const result = User.create({
        firebaseUID: 'firebase-uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firebaseUID).toBe('firebase-uid-123');
        expect(result.data.email).toBe(email.data);
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
        expect(result.data.displayName).toBe('John Doe');
        expect(result.data.role).toBe('user');
        expect(result.data.status).toBe('active');
        expect(result.data.avatarURL).toBe('');
        expect(result.data.metadata).toEqual({});
        expect(result.data.createdAt).toBeInstanceOf(Date);
        expect(result.data.updatedAt).toBeInstanceOf(Date);
      }
    });

    it('should create user with custom displayName if provided', () => {
      // Arrange
      const email = Email.create('jane@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      // Act
      const result = User.create({
        firebaseUID: 'uid-456',
        email: email.data,
        firstName: 'Jane',
        lastName: 'Smith',
        displayName: 'Jane S.',
        role: 'admin',
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.displayName).toBe('Jane S.');
      }
    });

    it('should create user with optional avatarURL', () => {
      // Arrange
      const email = Email.create('bob@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      // Act
      const result = User.create({
        firebaseUID: 'uid-789',
        email: email.data,
        firstName: 'Bob',
        lastName: 'Johnson',
        role: 'user',
        avatarURL: 'https://example.com/avatar.jpg',
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.avatarURL).toBe('https://example.com/avatar.jpg');
      }
    });

    it('should create user with metadata', () => {
      // Arrange
      const email = Email.create('alice@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      // Act
      const result = User.create({
        firebaseUID: 'uid-101',
        email: email.data,
        firstName: 'Alice',
        lastName: 'Williams',
        role: 'user',
        metadata: { preferences: { theme: 'dark' } },
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.metadata).toEqual({
          preferences: { theme: 'dark' },
        });
      }
    });

    it('should fail if firebaseUID is empty', () => {
      // Arrange
      const email = Email.create('test@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      // Act
      const result = User.create({
        firebaseUID: '',
        email: email.data,
        firstName: 'Test',
        lastName: 'User',
        role: 'user',
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('firebaseUID');
      }
    });

    it('should fail if firstName is empty', () => {
      // Arrange
      const email = Email.create('test@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      // Act
      const result = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: '',
        lastName: 'User',
        role: 'user',
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('First name is required');
      }
    });

    it('should fail if lastName is empty', () => {
      // Arrange
      const email = Email.create('test@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      // Act
      const result = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'Test',
        lastName: '',
        role: 'user',
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Last name');
      }
    });

    it('should fail if role is empty', () => {
      // Arrange
      const email = Email.create('test@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      // Act
      const result = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'Test',
        lastName: 'User',
        role: '',
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('role');
      }
    });

    it('should fail if firstName exceeds 50 characters', () => {
      // Arrange
      const email = Email.create('test@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      // Act
      const result = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'A'.repeat(51),
        lastName: 'User',
        role: 'user',
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('First name');
        expect(result.error.message).toContain('50');
      }
    });

    it('should fail if lastName exceeds 50 characters', () => {
      // Arrange
      const email = Email.create('test@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      // Act
      const result = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'Test',
        lastName: 'B'.repeat(51),
        role: 'user',
      });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Last name');
        expect(result.error.message).toContain('50');
      }
    });
  });

  describe('updateProfile', () => {
    it('should update firstName and regenerate displayName', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.updateProfile({ firstName: 'Johnny' });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firstName).toBe('Johnny');
        expect(result.data.displayName).toBe('Johnny Doe');
        expect(result.data.updatedAt.getTime()).toBeGreaterThanOrEqual(
          userResult.data.createdAt.getTime(),
        );
      }
    });

    it('should update lastName and regenerate displayName', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.updateProfile({ lastName: 'Smith' });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.lastName).toBe('Smith');
        expect(result.data.displayName).toBe('John Smith');
      }
    });

    it('should update displayName with custom value', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.updateProfile({
        displayName: 'Johnny D.',
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.displayName).toBe('Johnny D.');
      }
    });

    it('should update avatarURL', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.updateProfile({
        avatarURL: 'https://example.com/new-avatar.jpg',
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.avatarURL).toBe(
          'https://example.com/new-avatar.jpg',
        );
      }
    });

    it('should update metadata by merging with existing', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        metadata: { key1: 'value1' },
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.updateProfile({
        metadata: { key2: 'value2' },
      });

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.metadata).toEqual({
          key1: 'value1',
          key2: 'value2',
        });
      }
    });

    it('should fail if firstName is invalid', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.updateProfile({ firstName: '' });

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('First name');
      }
    });
  });

  describe('changeRole', () => {
    it('should update user role', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.changeRole('admin');

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.role).toBe('admin');
        expect(result.data.updatedAt.getTime()).toBeGreaterThanOrEqual(
          userResult.data.createdAt.getTime(),
        );
      }
    });

    it('should fail if role is empty', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.changeRole('');

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('role');
      }
    });
  });

  describe('suspend', () => {
    it('should suspend an active user', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.suspend();

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe('suspended');
      }
    });

    it('should fail if user is already deleted', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        status: 'deleted',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.suspend();

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('deleted');
      }
    });
  });

  describe('unsuspend', () => {
    it('should unsuspend a suspended user', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        status: 'suspended',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.unsuspend();

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe('active');
      }
    });

    it('should fail if user is deleted', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        status: 'deleted',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.unsuspend();

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('deleted');
      }
    });
  });

  describe('softDelete', () => {
    it('should mark user as deleted', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.softDelete();

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe('deleted');
      }
    });

    it('should succeed even if user is already deleted', () => {
      // Arrange
      const email = Email.create('john@example.com');
      if (!email.success) {
        throw new Error('Email creation failed');
      }

      const userResult = User.create({
        firebaseUID: 'uid-123',
        email: email.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        status: 'deleted',
      });

      if (!userResult.success) {
        throw new Error('User creation failed');
      }

      // Act
      const result = userResult.data.softDelete();

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe('deleted');
      }
    });
  });
});
