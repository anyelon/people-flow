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
        })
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
        })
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
        })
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

      expect(mockCollection.findOne).toHaveBeenCalledWith({
        firebaseUID: 'firebase-uid-123',
      });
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
});
