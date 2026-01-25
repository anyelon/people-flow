import { Db, Collection, ObjectId } from 'mongodb';
import {
  UserRepository,
  UserFilter,
  PaginationOptions,
  PaginatedResult,
} from '../../domain/repositories/user-repository.interface';
import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.vo';
import { Result } from '../../domain/types/result';
import { type Gender, type Address } from '@my-workspace/validation';

/**
 * MongoDB document structure for users collection
 */
interface UserDocument {
  _id?: ObjectId;
  firebaseUID: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  avatarURL: string;
  role: string;
  status: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
  // Extended profile fields
  gender?: Gender;
  genderDescription?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  address?: Address;
}

/**
 * MongoDB implementation of UserRepository
 *
 * Handles persistence of User entities to MongoDB users collection.
 * Maps between domain User entities and MongoDB documents.
 */
export class MongoUserRepository implements UserRepository {
  private readonly collection: Collection<UserDocument>;

  constructor(db: Db) {
    this.collection = db.collection<UserDocument>('users');
  }

  /**
   * Create a new user profile in MongoDB
   *
   * @param user - Domain User entity
   * @returns Created User or error
   */
  async create(user: User): Promise<Result<User>> {
    try {
      const document: UserDocument = this.mapUserToDocument(user);

      await this.collection.insertOne(document);

      return {
        success: true,
        data: user,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  /**
   * Find user by Firebase UID
   * Uses projection to exclude unused _id field
   *
   * @param firebaseUID - Firebase Authentication UID
   * @returns User or null if not found
   */
  async findByFirebaseUID(firebaseUID: string): Promise<Result<User | null>> {
    try {
      const document = await this.collection.findOne(
        { firebaseUID },
        { projection: { _id: 0 } },
      );

      if (!document) {
        return {
          success: true,
          data: null,
        };
      }

      const userResult = this.mapDocumentToUser(document);

      if (!userResult.success) {
        return {
          success: false,
          error: userResult.error,
        };
      }

      return {
        success: true,
        data: userResult.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  /**
   * Find user by email address
   * Uses projection to exclude unused _id field
   *
   * @param email - User email address
   * @returns User or null if not found
   */
  async findByEmail(email: string): Promise<Result<User | null>> {
    try {
      const document = await this.collection.findOne(
        { email },
        { projection: { _id: 0 } },
      );

      if (!document) {
        return {
          success: true,
          data: null,
        };
      }

      const userResult = this.mapDocumentToUser(document);

      if (!userResult.success) {
        return {
          success: false,
          error: userResult.error,
        };
      }

      return {
        success: true,
        data: userResult.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  /**
   * Update existing user profile
   *
   * @param user - Domain User entity
   * @returns Updated User or error
   */
  async update(user: User): Promise<Result<User>> {
    try {
      const document = this.mapUserToDocument(user);

      // Build $unset operation for optional fields that are undefined
      const unsetFields: Record<string, ''> = {};
      if (user.gender === undefined) {
        unsetFields.gender = '';
      }
      if (user.genderDescription === undefined) {
        unsetFields.genderDescription = '';
      }
      if (user.dateOfBirth === undefined) {
        unsetFields.dateOfBirth = '';
      }
      if (user.phoneNumber === undefined) {
        unsetFields.phoneNumber = '';
      }
      if (user.address === undefined) {
        unsetFields.address = '';
      }

      // Build update operation with $set and optionally $unset
      const updateOperation: Record<string, unknown> = {
        $set: document,
      };
      if (Object.keys(unsetFields).length > 0) {
        updateOperation.$unset = unsetFields;
      }

      await this.collection.updateOne(
        { firebaseUID: user.firebaseUID },
        updateOperation,
      );

      return {
        success: true,
        data: user,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  /**
   * Find all users with optional filtering and pagination
   *
   * @param filter - Optional filter criteria
   * @param pagination - Optional pagination options
   * @returns Paginated result with users
   */
  async findAll(
    filter?: UserFilter,
    pagination?: PaginationOptions,
  ): Promise<Result<PaginatedResult<User>>> {
    try {
      const query: Record<string, unknown> = {};

      if (filter?.role) {
        query.role = filter.role;
      }

      if (filter?.status) {
        query.status = filter.status;
      }

      if (filter?.search) {
        query.$or = [
          { firstName: { $regex: filter.search, $options: 'i' } },
          { lastName: { $regex: filter.search, $options: 'i' } },
          { email: { $regex: filter.search, $options: 'i' } },
        ];
      }

      const page = pagination?.page || 1;
      const limit = pagination?.limit || 10;
      const skip = (page - 1) * limit;

      const [documents, total] = await Promise.all([
        this.collection
          .find(query, { projection: { _id: 0 } })
          .skip(skip)
          .limit(limit)
          .toArray(),
        this.collection.countDocuments(query),
      ]);

      const users: User[] = [];
      for (const doc of documents) {
        const userResult = this.mapDocumentToUser(doc);
        if (userResult.success) {
          users.push(userResult.data);
        }
      }

      return {
        success: true,
        data: {
          data: users,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  /**
   * Check if a user exists by Firebase UID
   *
   * @param firebaseUID - Firebase Authentication UID
   * @returns True if exists, false otherwise
   */
  async exists(firebaseUID: string): Promise<Result<boolean>> {
    try {
      const count = await this.collection.countDocuments({ firebaseUID });
      return {
        success: true,
        data: count > 0,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  /**
   * Delete user profile (hard delete)
   *
   * @param firebaseUID - Firebase Authentication UID
   * @returns Success or error
   */
  async delete(firebaseUID: string): Promise<Result<void>> {
    try {
      await this.collection.deleteOne({ firebaseUID });
      return {
        success: true,
        data: undefined,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  /**
   * Maps User entity to MongoDB document
   *
   * @param user - Domain User entity
   * @returns MongoDB document
   */
  private mapUserToDocument(user: User): UserDocument {
    const document: UserDocument = {
      firebaseUID: user.firebaseUID,
      email: user.email.value,
      firstName: user.firstName,
      lastName: user.lastName,
      displayName: user.displayName,
      avatarURL: user.avatarURL,
      role: user.role,
      status: user.status,
      metadata: user.metadata,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    // Only include extended profile fields if they have values (not undefined)
    // This prevents MongoDB schema validation errors for optional fields
    if (user.gender !== undefined) {
      document.gender = user.gender;
    }
    if (user.genderDescription !== undefined) {
      document.genderDescription = user.genderDescription;
    }
    if (user.dateOfBirth !== undefined) {
      document.dateOfBirth = user.dateOfBirth;
    }
    if (user.phoneNumber !== undefined) {
      document.phoneNumber = user.phoneNumber;
    }
    if (user.address !== undefined) {
      document.address = user.address;
    }

    return document;
  }

  /**
   * Maps MongoDB document to User entity
   *
   * @param document - MongoDB document
   * @returns Domain User entity or error
   */
  private mapDocumentToUser(document: UserDocument): Result<User> {
    const emailResult = Email.create(document.email);

    if (!emailResult.success) {
      return {
        success: false,
        error: emailResult.error,
      };
    }

    return User.create({
      firebaseUID: document.firebaseUID,
      email: emailResult.data,
      firstName: document.firstName,
      lastName: document.lastName,
      displayName: document.displayName,
      avatarURL: document.avatarURL,
      role: document.role,
      status: document.status as 'active' | 'suspended' | 'deleted',
      metadata: document.metadata,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
      // Extended profile fields
      gender: document.gender,
      genderDescription: document.genderDescription,
      dateOfBirth: document.dateOfBirth,
      phoneNumber: document.phoneNumber,
      address: document.address,
    });
  }
}
