/**
 * Unit tests for User entity validation schemas
 *
 * Tests Zod schemas for user profile validation including:
 * - Firebase UID validation
 * - User role validation
 * - User status validation
 * - Complete user entity schema
 * - Profile update schema
 */

import {
  firebaseUIDSchema,
  userRoleSchema,
  userStatusSchema,
  avatarURLSchema,
  displayNameSchema,
  userEntitySchema,
  updateProfileSchema,
  type UserEntity,
  type UpdateProfile,
} from './user.schemas';

describe('User Entity Schemas', () => {
  describe('firebaseUIDSchema', () => {
    test('accepts valid Firebase UID', () => {
      const validUID = 'abc123XYZ456';
      const result = firebaseUIDSchema.safeParse(validUID);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe(validUID);
      }
    });

    test('rejects empty string', () => {
      const result = firebaseUIDSchema.safeParse('');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/required/i);
      }
    });

    test('rejects whitespace-only string', () => {
      const result = firebaseUIDSchema.safeParse('   ');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/required/i);
      }
    });

    test('trims whitespace from valid UID', () => {
      const result = firebaseUIDSchema.safeParse('  abc123  ');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('abc123');
      }
    });

    test('rejects UID exceeding maximum length', () => {
      const longUID = 'a'.repeat(129); // 128 is typical Firebase UID max
      const result = firebaseUIDSchema.safeParse(longUID);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/128 characters/i);
      }
    });
  });

  describe('userRoleSchema', () => {
    test('accepts "admin" role', () => {
      const result = userRoleSchema.safeParse('admin');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('admin');
      }
    });

    test('accepts "user" role', () => {
      const result = userRoleSchema.safeParse('user');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('user');
      }
    });

    test('accepts "guest" role', () => {
      const result = userRoleSchema.safeParse('guest');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('guest');
      }
    });

    test('rejects invalid role', () => {
      const result = userRoleSchema.safeParse('superuser');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/invalid/i);
      }
    });

    test('rejects empty string', () => {
      const result = userRoleSchema.safeParse('');

      expect(result.success).toBe(false);
    });
  });

  describe('userStatusSchema', () => {
    test('accepts "active" status', () => {
      const result = userStatusSchema.safeParse('active');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('active');
      }
    });

    test('accepts "suspended" status', () => {
      const result = userStatusSchema.safeParse('suspended');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('suspended');
      }
    });

    test('accepts "deleted" status', () => {
      const result = userStatusSchema.safeParse('deleted');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('deleted');
      }
    });

    test('rejects invalid status', () => {
      const result = userStatusSchema.safeParse('pending');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/invalid/i);
      }
    });
  });

  describe('avatarURLSchema', () => {
    test('accepts valid HTTPS URL', () => {
      const result = avatarURLSchema.safeParse(
        'https://example.com/avatar.png',
      );

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('https://example.com/avatar.png');
      }
    });

    test('accepts empty string', () => {
      const result = avatarURLSchema.safeParse('');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('');
      }
    });

    test('rejects invalid URL format', () => {
      const result = avatarURLSchema.safeParse('not-a-url');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/url/i);
      }
    });

    test('rejects URL exceeding maximum length', () => {
      const longURL = 'https://example.com/' + 'a'.repeat(2048);
      const result = avatarURLSchema.safeParse(longURL);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/2048 characters/i);
      }
    });
  });

  describe('displayNameSchema', () => {
    test('accepts valid display name', () => {
      const result = displayNameSchema.safeParse('John Doe');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('John Doe');
      }
    });

    test('accepts empty string', () => {
      const result = displayNameSchema.safeParse('');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('');
      }
    });

    test('trims whitespace', () => {
      const result = displayNameSchema.safeParse('  John Doe  ');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('John Doe');
      }
    });

    test('rejects display name exceeding maximum length', () => {
      const longName = 'a'.repeat(101);
      const result = displayNameSchema.safeParse(longName);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/100 characters/i);
      }
    });
  });

  describe('userEntitySchema', () => {
    const validUserEntity: UserEntity = {
      firebaseUID: 'firebase123',
      email: 'test@example.com',
      firstName: 'John',
      lastName: 'Doe',
      displayName: 'John Doe',
      avatarURL: '',
      role: 'user',
      status: 'active',
      metadata: {},
      createdAt: new Date('2026-01-16T00:00:00Z'),
      updatedAt: new Date('2026-01-16T00:00:00Z'),
    };

    test('accepts valid user entity', () => {
      const result = userEntitySchema.safeParse(validUserEntity);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firebaseUID).toBe('firebase123');
        expect(result.data.email).toBe('test@example.com');
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
        expect(result.data.role).toBe('user');
        expect(result.data.status).toBe('active');
      }
    });

    test('accepts user entity with optional avatar URL', () => {
      const entityWithAvatar: UserEntity = {
        ...validUserEntity,
        avatarURL: 'https://example.com/avatar.png',
      };
      const result = userEntitySchema.safeParse(entityWithAvatar);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.avatarURL).toBe('https://example.com/avatar.png');
      }
    });

    test('accepts user entity with metadata', () => {
      const entityWithMetadata: UserEntity = {
        ...validUserEntity,
        metadata: { lastLogin: '2026-01-16', loginCount: 5 },
      };
      const result = userEntitySchema.safeParse(entityWithMetadata);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.metadata).toEqual({
          lastLogin: '2026-01-16',
          loginCount: 5,
        });
      }
    });

    test('rejects entity with invalid email', () => {
      const invalidEntity = {
        ...validUserEntity,
        email: 'not-an-email',
      };
      const result = userEntitySchema.safeParse(invalidEntity);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/email/i);
      }
    });

    test('rejects entity with missing required fields', () => {
      const incompleteEntity = {
        firebaseUID: 'firebase123',
        email: 'test@example.com',
      };
      const result = userEntitySchema.safeParse(incompleteEntity);

      expect(result.success).toBe(false);
    });

    test('rejects entity with invalid role', () => {
      const invalidEntity = {
        ...validUserEntity,
        role: 'invalid-role',
      };
      const result = userEntitySchema.safeParse(invalidEntity);

      expect(result.success).toBe(false);
    });

    test('rejects entity with invalid status', () => {
      const invalidEntity = {
        ...validUserEntity,
        status: 'invalid-status',
      };
      const result = userEntitySchema.safeParse(invalidEntity);

      expect(result.success).toBe(false);
    });

    test('normalizes email to lowercase', () => {
      const entityWithUpperEmail = {
        ...validUserEntity,
        email: 'TEST@EXAMPLE.COM',
      };
      const result = userEntitySchema.safeParse(entityWithUpperEmail);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('test@example.com');
      }
    });
  });

  describe('updateProfileSchema', () => {
    test('accepts valid profile update with all fields', () => {
      const update: UpdateProfile = {
        firstName: 'Jane',
        lastName: 'Smith',
        displayName: 'Jane Smith',
        avatarURL: 'https://example.com/avatar.png',
        metadata: { preference: 'dark' },
      };
      const result = updateProfileSchema.safeParse(update);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firstName).toBe('Jane');
        expect(result.data.lastName).toBe('Smith');
      }
    });

    test('accepts partial profile update', () => {
      const partialUpdate = {
        firstName: 'Jane',
      };
      const result = updateProfileSchema.safeParse(partialUpdate);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firstName).toBe('Jane');
        expect(result.data.lastName).toBeUndefined();
      }
    });

    test('accepts empty update object', () => {
      const result = updateProfileSchema.safeParse({});

      expect(result.success).toBe(true);
    });

    test('rejects invalid firstName in update', () => {
      const invalidUpdate = {
        firstName: '', // Empty after trim
      };
      const result = updateProfileSchema.safeParse(invalidUpdate);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/first name/i);
      }
    });

    test('rejects invalid lastName in update', () => {
      const invalidUpdate = {
        lastName: '123', // Numbers not allowed
      };
      const result = updateProfileSchema.safeParse(invalidUpdate);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(
          /alphabetic characters/i,
        );
      }
    });

    test('rejects invalid avatarURL in update', () => {
      const invalidUpdate = {
        avatarURL: 'not-a-url',
      };
      const result = updateProfileSchema.safeParse(invalidUpdate);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/url/i);
      }
    });
  });
});
