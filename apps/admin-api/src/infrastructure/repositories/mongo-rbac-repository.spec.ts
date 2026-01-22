/**
 * Unit tests for MongoRBACRepository
 *
 * Tests MongoDB implementation of RBAC repository.
 * Following TDD - these tests should FAIL until implementation is complete.
 */

import { Db, Collection, ObjectId } from 'mongodb';
import { MongoRBACRepository } from './mongo-rbac-repository';
import { RBACRole } from '../../domain/entities/rbac-role.entity';

describe('MongoRBACRepository', () => {
  let mockDb: jest.Mocked<Db>;
  let mockCollection: jest.Mocked<Collection>;
  let repository: MongoRBACRepository;

  beforeEach(() => {
    // Create mock collection
    mockCollection = {
      findOne: jest.fn(),
      find: jest.fn(),
      insertOne: jest.fn(),
      updateOne: jest.fn(),
      deleteOne: jest.fn(),
      countDocuments: jest.fn(),
    } as unknown as jest.Mocked<Collection>;

    // Create mock db
    mockDb = {
      collection: jest.fn().mockReturnValue(mockCollection),
    } as unknown as jest.Mocked<Db>;

    // Create repository instance
    repository = new MongoRBACRepository(mockDb);
  });

  describe('findByRoleName', () => {
    test('returns role when found', async () => {
      // Arrange: Mock MongoDB document
      const mockDocument = {
        _id: new ObjectId(),
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full system access',
        permissions: [
          {
            entity: 'users',
            operations: ['read', 'write', 'list', 'delete'],
          },
        ],
        createdAt: new Date('2026-01-16T00:00:00Z'),
        updatedAt: new Date('2026-01-16T00:00:00Z'),
      };

      mockCollection.findOne.mockResolvedValue(mockDocument);

      // Act
      const result = await repository.findByRoleName('admin');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.roleName).toBe('admin');
      expect(result.data?.displayName).toBe('Administrator');
      expect(result.data?.permissions.length).toBe(1);
      expect(mockCollection.findOne).toHaveBeenCalledWith(
        { roleName: 'admin' },
        { projection: { _id: 0 } },
      );
    });

    test('returns null when role not found', async () => {
      // Arrange: Mock no document found
      mockCollection.findOne.mockResolvedValue(null);

      // Act
      const result = await repository.findByRoleName('nonexistent');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeNull();
      expect(mockCollection.findOne).toHaveBeenCalledWith(
        { roleName: 'nonexistent' },
        { projection: { _id: 0 } },
      );
    });

    test('returns error when MongoDB fails', async () => {
      // Arrange: Mock MongoDB error
      mockCollection.findOne.mockRejectedValue(new Error('Connection timeout'));

      // Act
      const result = await repository.findByRoleName('admin');

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toMatch(/connection timeout/i);
    });

    test('maps MongoDB document to RBACRole entity correctly', async () => {
      // Arrange: Mock MongoDB document with all fields
      const mockDocument = {
        _id: new ObjectId(),
        roleName: 'user',
        displayName: 'Regular User',
        description: 'Standard access',
        permissions: [
          {
            entity: 'profiles',
            operations: ['read', 'write'],
            conditions: { ownOnly: true },
          },
        ],
        createdAt: new Date('2026-01-15T00:00:00Z'),
        updatedAt: new Date('2026-01-16T00:00:00Z'),
      };

      mockCollection.findOne.mockResolvedValue(mockDocument);

      // Act
      const result = await repository.findByRoleName('user');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data?.roleName).toBe('user');
      expect(result.data?.displayName).toBe('Regular User');
      expect(result.data?.description).toBe('Standard access');
      expect(result.data?.permissions[0].conditions).toEqual({
        ownOnly: true,
      });
      expect(result.data?.createdAt).toEqual(mockDocument.createdAt);
      expect(result.data?.updatedAt).toEqual(mockDocument.updatedAt);
    });
  });

  describe('findAll', () => {
    test('returns all roles', async () => {
      // Arrange: Mock multiple roles
      const mockDocuments = [
        {
          _id: new ObjectId(),
          roleName: 'admin',
          displayName: 'Administrator',
          description: 'Full system access',
          permissions: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          _id: new ObjectId(),
          roleName: 'user',
          displayName: 'Regular User',
          description: 'Standard access',
          permissions: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockCollection.find.mockReturnValue({
        toArray: jest.fn().mockResolvedValue(mockDocuments),
      } as never);

      // Act
      const result = await repository.findAll();

      // Assert
      expect(result.success).toBe(true);
      expect(result.data?.length).toBe(2);
      expect(result.data?.[0].roleName).toBe('admin');
      expect(mockCollection.find).toHaveBeenCalledWith(
        {},
        { projection: { _id: 0 } },
      );
      expect(result.data?.[1].roleName).toBe('user');
    });

    test('returns empty array when no roles exist', async () => {
      // Arrange: Mock empty result
      mockCollection.find.mockReturnValue({
        toArray: jest.fn().mockResolvedValue([]),
      } as never);

      // Act
      const result = await repository.findAll();

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);
    });

    test('returns error when MongoDB fails', async () => {
      // Arrange: Mock MongoDB error
      mockCollection.find.mockReturnValue({
        toArray: jest.fn().mockRejectedValue(new Error('Database error')),
      } as never);

      // Act
      const result = await repository.findAll();

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('exists', () => {
    test('returns true when role exists', async () => {
      // Arrange: Mock role exists (countDocuments returns 1)
      mockCollection.countDocuments.mockResolvedValue(1);

      // Act
      const result = await repository.exists('admin');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
      expect(mockCollection.countDocuments).toHaveBeenCalledWith({
        roleName: 'admin',
      });
    });

    test('returns false when role does not exist', async () => {
      // Arrange: Mock role not found (countDocuments returns 0)
      mockCollection.countDocuments.mockResolvedValue(0);

      // Act
      const result = await repository.exists('nonexistent');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBe(false);
      expect(mockCollection.countDocuments).toHaveBeenCalledWith({
        roleName: 'nonexistent',
      });
    });

    test('returns error when MongoDB fails', async () => {
      // Arrange: Mock MongoDB error
      mockCollection.countDocuments.mockRejectedValue(
        new Error('Connection error'),
      );

      // Act
      const result = await repository.exists('admin');

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('countUsersWithRole', () => {
    test('returns user count for role', async () => {
      // Arrange: Create new repository with properly mocked collections
      const mockUsersCollection = {
        countDocuments: jest.fn().mockResolvedValue(42),
      } as unknown as jest.Mocked<Collection>;

      const mockDb2 = {
        collection: jest.fn().mockImplementation((name: string) => {
          if (name === 'users') {
            return mockUsersCollection;
          }
          return mockCollection;
        }),
      } as unknown as jest.Mocked<Db>;

      const testRepository = new MongoRBACRepository(mockDb2);

      // Act
      const result = await testRepository.countUsersWithRole('admin');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBe(42);
      expect(mockUsersCollection.countDocuments).toHaveBeenCalledWith({
        role: 'admin',
      });
    });

    test('returns 0 when no users have the role', async () => {
      // Arrange: Create new repository with count 0
      const mockUsersCollection = {
        countDocuments: jest.fn().mockResolvedValue(0),
      } as unknown as jest.Mocked<Collection>;

      const mockDb2 = {
        collection: jest.fn().mockImplementation((name: string) => {
          if (name === 'users') {
            return mockUsersCollection;
          }
          return mockCollection;
        }),
      } as unknown as jest.Mocked<Db>;

      const testRepository = new MongoRBACRepository(mockDb2);

      // Act
      const result = await testRepository.countUsersWithRole('guest');

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBe(0);
    });

    test('returns error when MongoDB fails', async () => {
      // Arrange: Create new repository with error mock
      const mockUsersCollection = {
        countDocuments: jest.fn().mockRejectedValue(new Error('Query error')),
      } as unknown as jest.Mocked<Collection>;

      const mockDb2 = {
        collection: jest.fn().mockImplementation((name: string) => {
          if (name === 'users') {
            return mockUsersCollection;
          }
          return mockCollection;
        }),
      } as unknown as jest.Mocked<Db>;

      const testRepository = new MongoRBACRepository(mockDb2);

      // Act
      const result = await testRepository.countUsersWithRole('admin');

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('create', () => {
    test('successfully creates a new role', async () => {
      // Arrange: Create new role entity
      const roleResult = RBACRole.create({
        roleName: 'moderator',
        displayName: 'Moderator',
        description: 'Can moderate content',
        permissions: [
          {
            entity: 'posts',
            operations: ['read', 'write', 'delete'],
          },
        ],
      });

      expect(roleResult.success).toBe(true);

      // Mock successful insert
      mockCollection.insertOne.mockResolvedValue({
        acknowledged: true,
        insertedId: 'mock-id',
      });

      // Act
      const result = await repository.create(roleResult.data!);

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.roleName).toBe('moderator');
      expect(result.data?.displayName).toBe('Moderator');
      expect(mockCollection.insertOne).toHaveBeenCalledWith(
        expect.objectContaining({
          roleName: 'moderator',
          displayName: 'Moderator',
          description: 'Can moderate content',
          permissions: [
            {
              entity: 'posts',
              operations: ['read', 'write', 'delete'],
            },
          ],
        }),
      );
    });

    test('returns error when insert is not acknowledged', async () => {
      // Arrange
      const roleResult = RBACRole.create({
        roleName: 'editor',
        displayName: 'Editor',
        description: 'Can edit content',
        permissions: [
          {
            entity: 'posts',
            operations: ['read', 'write'],
          },
        ],
      });

      expect(roleResult.success).toBe(true);

      // Mock failed insert (not acknowledged)
      mockCollection.insertOne.mockResolvedValue({
        acknowledged: false,
      });

      // Act
      const result = await repository.create(roleResult.data!);

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toContain('Failed to create role');
    });

    test('returns error when MongoDB fails', async () => {
      // Arrange
      const roleResult = RBACRole.create({
        roleName: 'viewer',
        displayName: 'Viewer',
        description: 'Read-only access',
        permissions: [
          {
            entity: 'posts',
            operations: ['read'],
          },
        ],
      });

      expect(roleResult.success).toBe(true);

      // Mock MongoDB error
      mockCollection.insertOne.mockRejectedValue(
        new Error('Database connection failed'),
      );

      // Act
      const result = await repository.create(roleResult.data!);

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toContain('Database connection failed');
    });

    test('preserves all role data including timestamps', async () => {
      // Arrange
      const now = new Date();
      const roleResult = RBACRole.create({
        roleName: 'tester',
        displayName: 'Tester',
        description: 'Testing role',
        permissions: [
          {
            entity: 'tests',
            operations: ['read', 'write'],
          },
        ],
      });

      expect(roleResult.success).toBe(true);

      // Mock successful insert
      mockCollection.insertOne.mockResolvedValue({
        acknowledged: true,
        insertedId: 'mock-id',
      });

      // Act
      const result = await repository.create(roleResult.data!);

      // Assert
      expect(result.success).toBe(true);
      expect(mockCollection.insertOne).toHaveBeenCalledWith(
        expect.objectContaining({
          roleName: 'tester',
          displayName: 'Tester',
          description: 'Testing role',
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        }),
      );
    });
  });

  describe('update', () => {
    test('successfully updates role', async () => {
      // Arrange: Create role to update
      const roleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'Updated User',
        description: 'Updated description',
        permissions: [
          {
            entity: 'profiles',
            operations: ['read', 'write'],
          },
        ],
      });

      expect(roleResult.success).toBe(true);

      mockCollection.updateOne.mockResolvedValue({
        matchedCount: 1,
        modifiedCount: 1,
        acknowledged: true,
        upsertedId: null,
        upsertedCount: 0,
      } as never);

      // Act
      const result = await repository.update(roleResult.data!);

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toEqual(roleResult.data);
      expect(mockCollection.updateOne).toHaveBeenCalledWith(
        { roleName: 'user' },
        {
          $set: expect.objectContaining({
            displayName: 'Updated User',
            description: 'Updated description',
            permissions: [
              {
                entity: 'profiles',
                operations: ['read', 'write'],
              },
            ],
          }),
        },
      );
    });

    test('returns error when role not found', async () => {
      // Arrange: Create role that doesn't exist
      const roleResult = RBACRole.create({
        roleName: 'nonexistent',
        displayName: 'Nonexistent',
        description: 'Does not exist',
        permissions: [],
      });

      expect(roleResult.success).toBe(true);

      mockCollection.updateOne.mockResolvedValue({
        matchedCount: 0,
        modifiedCount: 0,
        acknowledged: true,
        upsertedId: null,
        upsertedCount: 0,
      } as never);

      // Act
      const result = await repository.update(roleResult.data!);

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toMatch(/not found/i);
    });

    test('returns error when MongoDB fails', async () => {
      // Arrange: Create role
      const roleResult = RBACRole.create({
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full access',
        permissions: [],
      });

      expect(roleResult.success).toBe(true);

      mockCollection.updateOne.mockRejectedValue(new Error('Update failed'));

      // Act
      const result = await repository.update(roleResult.data!);

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.message).toBe('Update failed');
    });

    test('updates role with new permissions', async () => {
      // Arrange: Create role with updated permissions
      const roleResult = RBACRole.create({
        roleName: 'admin',
        displayName: 'Administrator',
        description: 'Full system access',
        permissions: [
          {
            entity: 'users',
            operations: ['read', 'write', 'list', 'delete'],
          },
          {
            entity: 'rbac',
            operations: ['read', 'write', 'list'],
          },
        ],
      });

      expect(roleResult.success).toBe(true);

      mockCollection.updateOne.mockResolvedValue({
        matchedCount: 1,
        modifiedCount: 1,
        acknowledged: true,
        upsertedId: null,
        upsertedCount: 0,
      } as never);

      // Act
      const result = await repository.update(roleResult.data!);

      // Assert
      expect(result.success).toBe(true);
      expect(mockCollection.updateOne).toHaveBeenCalledWith(
        { roleName: 'admin' },
        {
          $set: expect.objectContaining({
            permissions: [
              {
                entity: 'users',
                operations: ['read', 'write', 'list', 'delete'],
              },
              {
                entity: 'rbac',
                operations: ['read', 'write', 'list'],
              },
            ],
          }),
        },
      );
    });

    test('updates updatedAt timestamp', async () => {
      // Arrange: Create role
      const roleResult = RBACRole.create({
        roleName: 'user',
        displayName: 'User',
        description: 'Standard user',
        permissions: [],
      });

      expect(roleResult.success).toBe(true);

      mockCollection.updateOne.mockResolvedValue({
        matchedCount: 1,
        modifiedCount: 1,
        acknowledged: true,
        upsertedId: null,
        upsertedCount: 0,
      } as never);

      // Act
      const result = await repository.update(roleResult.data!);

      // Assert
      expect(result.success).toBe(true);
      expect(mockCollection.updateOne).toHaveBeenCalledWith(
        { roleName: 'user' },
        {
          $set: expect.objectContaining({
            updatedAt: expect.any(Date),
          }),
        },
      );
    });
  });
});
