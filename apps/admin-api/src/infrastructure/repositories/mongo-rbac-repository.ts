/**
 * MongoDB implementation of RBACRepository
 *
 * Handles persistence of RBAC Role entities to MongoDB rbac_roles collection.
 * Maps between domain RBACRole entities and MongoDB documents.
 */

import { Db, Collection, ObjectId } from 'mongodb';
import { RBACRepository } from '../../domain/repositories/rbac-repository.interface';
import { RBACRole, Permission } from '../../domain/entities/rbac-role.entity';
import { Result } from '../../domain/types/result';

/**
 * MongoDB document structure for rbac_roles collection
 */
interface RBACRoleDocument {
  _id?: ObjectId;
  roleName: string;
  displayName: string;
  description: string;
  permissions: Permission[];
  createdAt: Date;
  updatedAt: Date;
}

export class MongoRBACRepository implements RBACRepository {
  private readonly collection: Collection<RBACRoleDocument>;
  private readonly usersCollection: Collection;

  constructor(db: Db) {
    this.collection = db.collection<RBACRoleDocument>('rbac_roles');
    this.usersCollection = db.collection('users');
  }

  /**
   * Find role by roleName (primary lookup)
   * Uses projection to exclude unused _id field
   */
  async findByRoleName(roleName: string): Promise<Result<RBACRole | null>> {
    try {
      const document = await this.collection.findOne(
        { roleName },
        { projection: { _id: 0 } },
      );

      if (!document) {
        return {
          success: true,
          data: null,
        };
      }

      // Map MongoDB document to RBACRole entity
      const roleResult = this.documentToEntity(document);
      if (!roleResult.success) {
        return {
          success: false,
          error: roleResult.error,
        };
      }

      return {
        success: true,
        data: roleResult.data,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error : new Error('Unknown database error'),
      };
    }
  }

  /**
   * Find all roles
   * Uses projection to exclude unused _id field
   */
  async findAll(): Promise<Result<RBACRole[]>> {
    try {
      const documents = await this.collection
        .find({}, { projection: { _id: 0 } })
        .toArray();

      const roles: RBACRole[] = [];
      for (const document of documents) {
        const roleResult = this.documentToEntity(document);
        if (!roleResult.success) {
          return {
            success: false,
            error: roleResult.error,
          };
        }
        if (roleResult.data) {
          roles.push(roleResult.data);
        }
      }

      return {
        success: true,
        data: roles,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error : new Error('Unknown database error'),
      };
    }
  }

  /**
   * Create a new role
   */
  async create(role: RBACRole): Promise<Result<RBACRole>> {
    try {
      const document: RBACRoleDocument = {
        roleName: role.roleName,
        displayName: role.displayName,
        description: role.description,
        permissions: role.permissions,
        createdAt: role.createdAt,
        updatedAt: role.updatedAt,
      };

      const result = await this.collection.insertOne(document);

      if (!result.acknowledged) {
        return {
          success: false,
          error: new Error('Failed to create role in database'),
        };
      }

      return {
        success: true,
        data: role,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error : new Error('Unknown database error'),
      };
    }
  }

  /**
   * Update existing role
   */
  async update(role: RBACRole): Promise<Result<RBACRole>> {
    try {
      const updateDocument = {
        displayName: role.displayName,
        description: role.description,
        permissions: role.permissions,
        updatedAt: role.updatedAt,
      };

      const result = await this.collection.updateOne(
        { roleName: role.roleName },
        { $set: updateDocument },
      );

      if (result.matchedCount === 0) {
        return {
          success: false,
          error: new Error(`Role '${role.roleName}' not found`),
        };
      }

      return {
        success: true,
        data: role,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error : new Error('Unknown database error'),
      };
    }
  }

  /**
   * Delete role by roleName
   * Should fail if there are users assigned to this role
   */
  async delete(roleName: string): Promise<Result<void>> {
    try {
      // Check if users have this role
      const userCountResult = await this.countUsersWithRole(roleName);
      if (!userCountResult.success) {
        return {
          success: false,
          error: userCountResult.error,
        };
      }

      if (userCountResult.data && userCountResult.data > 0) {
        return {
          success: false,
          error: new Error(
            `Cannot delete role '${roleName}': ${userCountResult.data} users are assigned to this role`,
          ),
        };
      }

      const result = await this.collection.deleteOne({ roleName });

      if (result.deletedCount === 0) {
        return {
          success: false,
          error: new Error(`Role '${roleName}' not found`),
        };
      }

      return {
        success: true,
        data: undefined,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error : new Error('Unknown database error'),
      };
    }
  }

  /**
   * Check if a role exists
   * Optimized with countDocuments for faster existence check
   */
  async exists(roleName: string): Promise<Result<boolean>> {
    try {
      const count = await this.collection.countDocuments({ roleName });

      return {
        success: true,
        data: count > 0,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error : new Error('Unknown database error'),
      };
    }
  }

  /**
   * Count users assigned to a specific role
   * Used to prevent deleting roles with assigned users
   */
  async countUsersWithRole(roleName: string): Promise<Result<number>> {
    try {
      const count = await this.usersCollection.countDocuments({
        role: roleName,
      });

      return {
        success: true,
        data: count,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error : new Error('Unknown database error'),
      };
    }
  }

  /**
   * Map MongoDB document to RBACRole entity
   */
  private documentToEntity(
    document: RBACRoleDocument,
  ): Result<RBACRole | null> {
    const roleResult = RBACRole.create({
      roleName: document.roleName,
      displayName: document.displayName,
      description: document.description,
      permissions: document.permissions,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    });

    if (!roleResult.success) {
      return {
        success: false,
        error: roleResult.error,
      };
    }

    return {
      success: true,
      data: roleResult.data,
    };
  }
}
