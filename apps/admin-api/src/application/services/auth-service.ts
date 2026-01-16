import { Auth } from 'firebase-admin/auth';
import { Result } from '../../domain/types/result';
import { UserRepository } from '../../domain/repositories/user-repository.interface';
import { SignUpRequest } from '../dtos/sign-up.dto';
import { UserProfileResponse } from '../dtos/user-profile.dto';
import { Email } from '../../domain/value-objects/email.vo';
import { User } from '../../domain/entities/user.entity';

/**
 * Authentication Service
 *
 * Coordinates Firebase Authentication and MongoDB user profile operations.
 * Implements business logic for user registration, authentication, and session management.
 */
export class AuthService {
  constructor(
    private readonly firebaseAuth: Auth,
    private readonly userRepository: UserRepository
  ) {}

  /**
   * Sign up a new user
   *
   * Creates both Firebase Authentication account and MongoDB user profile.
   * Uses transaction-like behavior: if MongoDB fails, Firebase account is orphaned
   * but can be cleaned up or linked later.
   *
   * @param request - Sign-up request data
   * @returns User profile response or error
   */
  async signUp(
    request: SignUpRequest
  ): Promise<Result<UserProfileResponse, Error>> {
    // Validate email using domain value object
    const emailResult = Email.create(request.email);
    if (!emailResult.success) {
      return {
        success: false,
        error: emailResult.error,
      };
    }

    // Validate first name (basic validation, detailed in domain layer)
    if (!request.firstName || request.firstName.trim() === '') {
      return {
        success: false,
        error: new Error('firstName is required and cannot be empty'),
      };
    }

    // Validate last name (basic validation, detailed in domain layer)
    if (!request.lastName || request.lastName.trim() === '') {
      return {
        success: false,
        error: new Error('lastName is required and cannot be empty'),
      };
    }

    try {
      // Step 1: Create Firebase Authentication account
      const firebaseUser = await this.firebaseAuth.createUser({
        email: request.email,
        password: request.password,
        emailVerified: false,
      });

      // Step 2: Create User entity
      const userResult = User.create({
        firebaseUID: firebaseUser.uid,
        email: emailResult.data,
        firstName: request.firstName.trim(),
        lastName: request.lastName.trim(),
        role: 'user', // Default role for new users
      });

      if (!userResult.success) {
        return {
          success: false,
          error: userResult.error,
        };
      }

      // Step 3: Persist to MongoDB
      const createResult = await this.userRepository.create(userResult.data);

      if (!createResult.success) {
        return {
          success: false,
          error: createResult.error,
        };
      }

      // Step 4: Return user profile response
      return {
        success: true,
        data: this.mapUserToResponse(createResult.data),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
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
