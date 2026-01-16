import { Result } from '../../domain/types/result';
import { UserRepository } from '../../domain/repositories/user-repository.interface';
import { UserProfileResponse } from '../dtos/user-profile.dto';
import { Email } from '../../domain/value-objects/email.vo';
import { User } from '../../domain/entities/user.entity';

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
    data: CreateProfileData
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
      status: user.status as 'active' | 'inactive',
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
