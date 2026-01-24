import { Db, Collection, ObjectId, InsertOneResult } from 'mongodb';
import { MongoUserRepository } from './mongo-user-repository';
import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.vo';

describe('MongoUserRepository', () => {
  let repository: MongoUserRepository;
  let mockDb: jest.Mocked<Db>;
  let mockCollection: jest.Mocked<Collection>;

  beforeEach(() => {
    mockCollection = {
      insertOne: jest.fn(),
      findOne: jest.fn(),
      updateOne: jest.fn(),
      find: jest.fn(),
      deleteOne: jest.fn(),
      countDocuments: jest.fn(),
    } as unknown as jest.Mocked<Collection>;

    mockDb = {
      collection: jest.fn().mockReturnValue(mockCollection),
    } as unknown as jest.Mocked<Db>;

    repository = new MongoUserRepository(mockDb);
  });

  describe('create', () => {
    it('should successfully create user in MongoDB', async () => {
      const emailResult = Email.create('test@example.com');
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: 'firebase-uid-123',
        email: emailResult.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      const user = userResult.data;
      const insertedId = new ObjectId();

      mockCollection.insertOne.mockResolvedValue({
        acknowledged: true,
        insertedId,
      } as InsertOneResult);

      const result = await repository.create(user);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.firebaseUID).toBe('firebase-uid-123');
        expect(result.data.email.value).toBe('test@example.com');
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
        expect(result.data.role).toBe('user');
        expect(result.data.status).toBe('active');
      }

      expect(mockCollection.insertOne).toHaveBeenCalledWith(
        expect.objectContaining({
          firebaseUID: 'firebase-uid-123',
          email: 'test@example.com',
          firstName: 'John',
          lastName: 'Doe',
          role: 'user',
          status: 'active',
        }),
      );
    });

    it('should return error if MongoDB insertOne fails', async () => {
      const emailResult = Email.create('test@example.com');
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: 'firebase-uid-123',
        email: emailResult.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      const mongoError = new Error('Duplicate key error');
      mockCollection.insertOne.mockRejectedValue(mongoError);

      const result = await repository.create(userResult.data);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Duplicate key error');
      }
    });

    it('should store all user fields correctly', async () => {
      const emailResult = Email.create('test@example.com');
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: 'firebase-uid-123',
        email: emailResult.data,
        firstName: 'John',
        lastName: 'Doe',
        displayName: 'John D.',
        avatarURL: 'https://example.com/avatar.jpg',
        role: 'admin',
        status: 'active',
        metadata: { source: 'signup' },
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      const insertedId = new ObjectId();
      mockCollection.insertOne.mockResolvedValue({
        acknowledged: true,
        insertedId,
      } as InsertOneResult);

      await repository.create(userResult.data);

      expect(mockCollection.insertOne).toHaveBeenCalledWith(
        expect.objectContaining({
          firebaseUID: 'firebase-uid-123',
          email: 'test@example.com',
          firstName: 'John',
          lastName: 'Doe',
          displayName: 'John D.',
          avatarURL: 'https://example.com/avatar.jpg',
          role: 'admin',
          status: 'active',
          metadata: { source: 'signup' },
        }),
      );
    });

    it('should store createdAt and updatedAt as Date objects', async () => {
      const emailResult = Email.create('test@example.com');
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: 'firebase-uid-123',
        email: emailResult.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      const insertedId = new ObjectId();
      mockCollection.insertOne.mockResolvedValue({
        acknowledged: true,
        insertedId,
      } as InsertOneResult);

      await repository.create(userResult.data);

      expect(mockCollection.insertOne).toHaveBeenCalledWith(
        expect.objectContaining({
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        }),
      );
    });
  });

  describe('findByFirebaseUID', () => {
    it('should successfully find user by Firebase UID', async () => {
      const mongoDoc = {
        _id: new ObjectId(),
        firebaseUID: 'firebase-uid-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        displayName: 'John Doe',
        avatarURL: '',
        role: 'user',
        status: 'active',
        metadata: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockCollection.findOne.mockResolvedValue(mongoDoc);

      const result = await repository.findByFirebaseUID('firebase-uid-123');

      expect(result.success).toBe(true);
      if (result.success && result.data) {
        expect(result.data.firebaseUID).toBe('firebase-uid-123');
        expect(result.data.email.value).toBe('test@example.com');
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
      }

      expect(mockCollection.findOne).toHaveBeenCalledWith(
        { firebaseUID: 'firebase-uid-123' },
        { projection: { _id: 0 } },
      );
    });

    it('should return null if user not found', async () => {
      mockCollection.findOne.mockResolvedValue(null);

      const result = await repository.findByFirebaseUID('nonexistent-uid');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBeNull();
      }
    });

    it('should return error if MongoDB query fails', async () => {
      const mongoError = new Error('Connection timeout');
      mockCollection.findOne.mockRejectedValue(mongoError);

      const result = await repository.findByFirebaseUID('firebase-uid-123');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Connection timeout');
      }
    });
  });

  describe('update', () => {
    it('should successfully update user in MongoDB', async () => {
      const emailResult = Email.create('updated@example.com');
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: 'firebase-uid-123',
        email: emailResult.data,
        firstName: 'Jane',
        lastName: 'Smith',
        role: 'admin',
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      const user = userResult.data;

      mockCollection.updateOne.mockResolvedValue({
        acknowledged: true,
        matchedCount: 1,
        modifiedCount: 1,
        upsertedId: null,
        upsertedCount: 0,
      });

      const result = await repository.update(user);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe(user);
      }

      expect(mockCollection.updateOne).toHaveBeenCalledWith(
        { firebaseUID: user.firebaseUID },
        {
          $set: expect.objectContaining({
            firebaseUID: user.firebaseUID,
            email: user.email.value,
            firstName: user.firstName,
            lastName: user.lastName,
            displayName: user.displayName,
            avatarURL: user.avatarURL,
            role: user.role,
            status: user.status,
            metadata: user.metadata,
            createdAt: expect.any(Date),
            updatedAt: expect.any(Date),
          }),
          // Extended profile fields are undefined, so they should be unset
          $unset: {
            gender: '',
            genderDescription: '',
            dateOfBirth: '',
            phoneNumber: '',
            address: '',
          },
        },
      );
    });

    it('should return error if MongoDB updateOne fails', async () => {
      const emailResult = Email.create('test@example.com');
      if (!emailResult.success) {
        throw new Error('Test setup failed');
      }

      const userResult = User.create({
        firebaseUID: 'firebase-uid-123',
        email: emailResult.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      if (!userResult.success) {
        throw new Error('Test setup failed');
      }

      const user = userResult.data;
      const mongoError = new Error('Update failed');
      mockCollection.updateOne.mockRejectedValue(mongoError);

      const result = await repository.update(user);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Update failed');
      }
    });
  });

  describe('findAll', () => {
    it('should return paginated list of users', async () => {
      const email1Result = Email.create('user1@example.com');
      const email2Result = Email.create('user2@example.com');

      if (!email1Result.success || !email2Result.success) {
        throw new Error('Test setup failed');
      }

      const user1Result = User.create({
        firebaseUID: 'uid-1',
        email: email1Result.data,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
      });

      const user2Result = User.create({
        firebaseUID: 'uid-2',
        email: email2Result.data,
        firstName: 'Jane',
        lastName: 'Smith',
        role: 'admin',
      });

      if (!user1Result.success || !user2Result.success) {
        throw new Error('Test setup failed');
      }

      const mockDocuments = [
        {
          _id: new ObjectId(),
          firebaseUID: 'uid-1',
          email: 'user1@example.com',
          firstName: 'John',
          lastName: 'Doe',
          displayName: 'John Doe',
          avatarURL: '',
          role: 'user',
          status: 'active',
          metadata: {},
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          _id: new ObjectId(),
          firebaseUID: 'uid-2',
          email: 'user2@example.com',
          firstName: 'Jane',
          lastName: 'Smith',
          displayName: 'Jane Smith',
          avatarURL: '',
          role: 'admin',
          status: 'active',
          metadata: {},
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const mockCursor = {
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        toArray: jest.fn().mockResolvedValue(mockDocuments),
      };

      mockCollection.find.mockReturnValue(mockCursor as never);
      mockCollection.countDocuments.mockResolvedValue(2);

      const result = await repository.findAll(undefined, {
        page: 1,
        limit: 10,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.data).toHaveLength(2);
        expect(result.data.total).toBe(2);
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(10);
        expect(result.data.totalPages).toBe(1);
      }

      expect(mockCollection.find).toHaveBeenCalledWith(
        {},
        { projection: { _id: 0 } },
      );
      expect(mockCursor.skip).toHaveBeenCalledWith(0);
      expect(mockCursor.limit).toHaveBeenCalledWith(10);
    });

    it('should filter users by role', async () => {
      const mockCursor = {
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        toArray: jest.fn().mockResolvedValue([]),
      };

      mockCollection.find.mockReturnValue(mockCursor as never);
      mockCollection.countDocuments.mockResolvedValue(0);

      await repository.findAll({ role: 'admin' }, { page: 1, limit: 10 });

      expect(mockCollection.find).toHaveBeenCalledWith(
        { role: 'admin' },
        { projection: { _id: 0 } },
      );
    });

    it('should filter users by status', async () => {
      const mockCursor = {
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        toArray: jest.fn().mockResolvedValue([]),
      };

      mockCollection.find.mockReturnValue(mockCursor as never);
      mockCollection.countDocuments.mockResolvedValue(0);

      await repository.findAll({ status: 'suspended' }, { page: 1, limit: 10 });

      expect(mockCollection.find).toHaveBeenCalledWith(
        { status: 'suspended' },
        { projection: { _id: 0 } },
      );
    });

    it('should filter users by search term', async () => {
      const mockCursor = {
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        toArray: jest.fn().mockResolvedValue([]),
      };

      mockCollection.find.mockReturnValue(mockCursor as never);
      mockCollection.countDocuments.mockResolvedValue(0);

      await repository.findAll({ search: 'john' }, { page: 1, limit: 10 });

      expect(mockCollection.find).toHaveBeenCalledWith(
        {
          $or: [
            { firstName: { $regex: 'john', $options: 'i' } },
            { lastName: { $regex: 'john', $options: 'i' } },
            { email: { $regex: 'john', $options: 'i' } },
          ],
        },
        { projection: { _id: 0 } },
      );
    });

    it('should handle pagination correctly', async () => {
      const mockCursor = {
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        toArray: jest.fn().mockResolvedValue([]),
      };

      mockCollection.find.mockReturnValue(mockCursor as never);
      mockCollection.countDocuments.mockResolvedValue(25);

      const result = await repository.findAll(undefined, {
        page: 3,
        limit: 10,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(3);
        expect(result.data.limit).toBe(10);
        expect(result.data.totalPages).toBe(3);
      }

      expect(mockCursor.skip).toHaveBeenCalledWith(20); // (page 3 - 1) * 10
      expect(mockCursor.limit).toHaveBeenCalledWith(10);
    });

    it('should use default pagination if not provided', async () => {
      const mockCursor = {
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        toArray: jest.fn().mockResolvedValue([]),
      };

      mockCollection.find.mockReturnValue(mockCursor as never);
      mockCollection.countDocuments.mockResolvedValue(0);

      await repository.findAll();

      expect(mockCursor.skip).toHaveBeenCalledWith(0); // Default page 1
      expect(mockCursor.limit).toHaveBeenCalledWith(10); // Default limit 10
    });

    it('should return error if MongoDB query fails', async () => {
      const mongoError = new Error('Database error');
      mockCollection.find.mockImplementation(() => {
        throw mongoError;
      });

      const result = await repository.findAll();

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toBe('Database error');
      }
    });
  });
});
