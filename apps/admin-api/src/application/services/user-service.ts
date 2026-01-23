import { Result } from '../../domain/types/result';
import { UserRepository } from '../../domain/repositories/user-repository.interface';
import { UserProfileResponse } from '../dtos/user-profile.dto';
import { Email } from '../../domain/value-objects/email.vo';
import { User } from '../../domain/entities/user.entity';
import { type Gender, type Address } from '@my-workspace/validation';

export interface CreateProfileData {
  firebaseUID: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

/**
 * User Service
 *
 * Handles user profile operations and business logic.
 * Coordinates between domain layer (User entity) and infrastructure layer (UserRepository).
 */
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  /**
   * Create a new user profile in MongoDB
   *
   * Validates input data, creates domain User entity, and persists to repository.
   *
   * @param data - User profile creation data
   * @returns User profile response or error
   */
  async createProfile(
    data: CreateProfileData,
  ): Promise<Result<UserProfileResponse, Error>> {
    // Validate email using domain value object
    const emailResult = Email.create(data.email);
    if (!emailResult.success) {
      return {
        success: false,
        error: emailResult.error,
      };
    }

    // Trim names
    const firstName = data.firstName.trim();
    const lastName = data.lastName.trim();
    const firebaseUID = data.firebaseUID.trim();
    const role = data.role.trim();

    // Create User entity (validates all business rules)
    const userResult = User.create({
      firebaseUID,
      email: emailResult.data,
      firstName,
      lastName,
      role,
    });

    if (!userResult.success) {
      return {
        success: false,
        error: userResult.error,
      };
    }

    // Persist to repository
    const createResult = await this.userRepository.create(userResult.data);

    if (!createResult.success) {
      return {
        success: false,
        error: createResult.error,
      };
    }

    // Map to response DTO
    return {
      success: true,
      data: this.mapUserToResponse(createResult.data),
    };
  }

  /**
   * List users with pagination
   *
   * @param options - Pagination options
   * @returns Paginated list of users
   */
  async listUsers(options: { page: number; pageSize: number }): Promise<
    Result<
      {
        data: UserProfileResponse[];
        total: number;
        page: number;
        pageSize: number;
      },
      Error
    >
  > {
    const result = await this.userRepository.findAll(
      undefined, // No filter
      { page: options.page, limit: options.pageSize },
    );

    if (!result.success) {
      return {
        success: false,
        error: result.error,
      };
    }

    const paginatedResult = result.data;

    return {
      success: true,
      data: {
        data: paginatedResult.data.map((user: User) =>
          this.mapUserToResponse(user),
        ),
        total: paginatedResult.total,
        page: paginatedResult.page,
        pageSize: paginatedResult.limit,
      },
    };
  }

  /**
   * Get user by MongoDB ID
   *
   * @param id - MongoDB document ID
   * @returns User profile or error
   */
  async getUserById(id: string): Promise<Result<UserProfileResponse, Error>> {
    // Note: For simplicity, using findByFirebaseUID with the ID
    // In a real implementation, we'd have a findById method
    const result = await this.userRepository.findByFirebaseUID(id);

    if (!result.success) {
      return {
        success: false,
        error: result.error,
      };
    }

    if (!result.data) {
      return {
        success: false,
        error: new Error('User not found'),
      };
    }

    return {
      success: true,
      data: this.mapUserToResponse(result.data),
    };
  }

  /**
   * Update user profile
   *
   * @param id - MongoDB document ID
   * @param updates - Profile updates
   * @returns Updated user profile or error
   */
  async updateUserProfile(
    id: string,
    updates: {
      firstName?: string;
      lastName?: string;
      displayName?: string;
      avatarURL?: string;
      metadata?: Record<string, unknown>;
      // Extended profile fields
      gender?: Gender;
      genderDescription?: string;
      dateOfBirth?: string;
      phoneNumber?: string;
      address?: Address;
    },
  ): Promise<Result<UserProfileResponse, Error>> {
    // Get current user
    const userResult = await this.userRepository.findByFirebaseUID(id);

    if (!userResult.success) {
      return {
        success: false,
        error: userResult.error,
      };
    }

    if (!userResult.data) {
      return {
        success: false,
        error: new Error('User not found'),
      };
    }

    // Apply updates using domain entity method
    const updatedUserResult = userResult.data.updateProfile(updates);

    if (!updatedUserResult.success) {
      return {
        success: false,
        error: updatedUserResult.error,
      };
    }

    // Persist changes
    const saveResult = await this.userRepository.update(updatedUserResult.data);

    if (!saveResult.success) {
      return {
        success: false,
        error: saveResult.error,
      };
    }

    return {
      success: true,
      data: this.mapUserToResponse(saveResult.data),
    };
  }

  /**
   * Soft delete user
   *
   * @param id - MongoDB document ID
   * @returns Success or error
   */
  async deleteUser(id: string): Promise<Result<void, Error>> {
    // Get current user
    const userResult = await this.userRepository.findByFirebaseUID(id);

    if (!userResult.success) {
      return {
        success: false,
        error: userResult.error,
      };
    }

    if (!userResult.data) {
      return {
        success: false,
        error: new Error('User not found'),
      };
    }

    // Apply soft delete using domain entity method
    const deletedUserResult = userResult.data.softDelete();

    if (!deletedUserResult.success) {
      return {
        success: false,
        error: deletedUserResult.error,
      };
    }

    // Persist changes
    const saveResult = await this.userRepository.update(deletedUserResult.data);

    if (!saveResult.success) {
      return {
        success: false,
        error: saveResult.error,
      };
    }

    return {
      success: true,
      data: undefined,
    };
  }

  /**
   * Maps User entity to UserProfileResponse DTO
   *
   * @param user - Domain User entity
   * @returns UserProfileResponse DTO
   */
  private mapUserToResponse(user: User): UserProfileResponse {
    return {
      id: '', // Will be set by repository when MongoDB ObjectId is available
      firebaseUid: user.firebaseUID,
      email: user.email.value,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      // Extended profile fields
      gender: user.gender,
      genderDescription: user.genderDescription,
      dateOfBirth: user.dateOfBirth,
      phoneNumber: user.phoneNumber,
      address: user.address,
    };
  }
}
