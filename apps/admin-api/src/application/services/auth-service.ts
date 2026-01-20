import { Auth } from 'firebase-admin/auth';
import { Result } from '../../domain/types/result';
import { UserRepository } from '../../domain/repositories/user-repository.interface';
import { SignUpRequest } from '../dtos/sign-up.dto';
import { SignInRequest, SignInResponse } from '../dtos/sign-in.dto';
import { UserProfileResponse } from '../dtos/user-profile.dto';
import { Email } from '../../domain/value-objects/email.vo';
import { User } from '../../domain/entities/user.entity';

// Session cookie expiration: 24 hours
const SESSION_EXPIRATION_MS = 60 * 60 * 24 * 1000;

/**
 * Authentication Service
 *
 * Coordinates Firebase Authentication and MongoDB user profile operations.
 * Implements business logic for user registration, authentication, and session management.
 */
export class AuthService {
  private readonly firebaseApiKey: string;
  private readonly firebaseAuthEmulatorHost: string | undefined;

  constructor(
    private readonly firebaseAuth: Auth,
    private readonly userRepository: UserRepository,
  ) {
    // For emulator, use a placeholder key since emulator doesn't validate it
    // For production, FIREBASE_API_KEY must be set
    this.firebaseAuthEmulatorHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
    this.firebaseApiKey = this.firebaseAuthEmulatorHost
      ? process.env.FIREBASE_API_KEY || 'emulator-key'
      : process.env.FIREBASE_API_KEY || '';

    if (!this.firebaseApiKey && !this.firebaseAuthEmulatorHost) {
      console.warn(
        '[AuthService] FIREBASE_API_KEY is not set for production environment',
      );
    }
  }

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
    request: SignUpRequest,
  ): Promise<Result<UserProfileResponse, Error>> {
    console.log('[AuthService] Sign-up started for email:', request.email);

    // Validate email using domain value object
    const emailResult = Email.create(request.email);
    if (!emailResult.success) {
      console.error(
        '[AuthService] Email validation failed:',
        emailResult.error.message,
      );
      return {
        success: false,
        error: emailResult.error,
      };
    }

    // Validate first name (basic validation, detailed in domain layer)
    if (!request.firstName || request.firstName.trim() === '') {
      console.error('[AuthService] firstName validation failed');
      return {
        success: false,
        error: new Error('firstName is required and cannot be empty'),
      };
    }

    // Validate last name (basic validation, detailed in domain layer)
    if (!request.lastName || request.lastName.trim() === '') {
      console.error('[AuthService] lastName validation failed');
      return {
        success: false,
        error: new Error('lastName is required and cannot be empty'),
      };
    }

    try {
      // Step 1: Create Firebase Authentication account
      // Use REST API for emulator (Admin SDK createUser doesn't work with REST API sign-in in emulator)
      // Use Admin SDK for production (more secure, doesn't require API key exposure)
      let firebaseUID: string;

      try {
        if (this.firebaseAuthEmulatorHost) {
          console.log(
            '[AuthService] Creating user with Firebase REST API (emulator)',
          );
          const createResult = await this.createUserWithRestApi(
            request.email,
            request.password,
          );
          if (!createResult.success) {
            console.error(
              '[AuthService] Firebase REST API sign-up failed:',
              createResult.error.message,
            );
            return {
              success: false,
              error: createResult.error,
            };
          }
          firebaseUID = createResult.data.uid;
          console.log('[AuthService] Firebase user created:', { firebaseUID });
        } else {
          console.log(
            '[AuthService] Creating user with Firebase Admin SDK (production)',
          );
          const firebaseUser = await this.firebaseAuth.createUser({
            email: request.email,
            password: request.password,
            emailVerified: false,
          });
          firebaseUID = firebaseUser.uid;
          console.log('[AuthService] Firebase user created:', { firebaseUID });
        }
      } catch (firebaseError) {
        console.error(
          '[AuthService] Firebase user creation error:',
          firebaseError instanceof Error
            ? firebaseError.message
            : String(firebaseError),
        );
        throw firebaseError;
      }

      // Step 2: Create User entity
      try {
        console.log('[AuthService] Creating User entity');
        const userResult = User.create({
          firebaseUID: firebaseUID,
          email: emailResult.data,
          firstName: request.firstName.trim(),
          lastName: request.lastName.trim(),
          role: 'user', // Default role for new users
        });

        if (!userResult.success) {
          console.error(
            '[AuthService] User entity creation failed:',
            userResult.error.message,
          );
          return {
            success: false,
            error: userResult.error,
          };
        }
        console.log('[AuthService] User entity created successfully');

        // Step 3: Persist to MongoDB
        console.log('[AuthService] Persisting user to MongoDB');
        const createResult = await this.userRepository.create(userResult.data);

        if (!createResult.success) {
          console.error(
            '[AuthService] MongoDB persistence failed:',
            createResult.error.message,
          );
          return {
            success: false,
            error: createResult.error,
          };
        }
        console.log('[AuthService] User persisted to MongoDB successfully');

        // Step 4: Return user profile response
        const response = this.mapUserToResponse(createResult.data);
        console.log('[AuthService] Sign-up completed successfully');
        return {
          success: true,
          data: response,
        };
      } catch (entityError) {
        console.error(
          '[AuthService] User entity or persistence error:',
          entityError instanceof Error
            ? entityError.message
            : String(entityError),
        );
        throw entityError;
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('[AuthService] Sign-up error (catch block):', errorMsg);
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
      status: user.status,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }

  /**
   * Sign in an existing user
   *
   * Verifies credentials with Firebase Authentication, retrieves user profile from MongoDB,
   * and creates a session cookie for subsequent requests.
   *
   * @param request - Sign-in request data (email and password)
   * @returns Sign-in response with session cookie or error
   */
  async signIn(request: SignInRequest): Promise<Result<SignInResponse, Error>> {
    // Validate email format
    const emailResult = Email.create(request.email);
    if (!emailResult.success) {
      return {
        success: false,
        error: emailResult.error,
      };
    }

    // Validate password is not empty
    if (!request.password || request.password.trim() === '') {
      return {
        success: false,
        error: new Error('Password is required'),
      };
    }

    try {
      // Step 1: Verify credentials with Firebase REST API
      const idToken = await this.verifyCredentialsWithFirebase(
        request.email,
        request.password,
      );

      if (!idToken.success) {
        // Log failed sign-in attempt
        console.warn('[AuthService] Sign-in failed', {
          email: request.email,
          reason: idToken.error.message,
          timestamp: new Date().toISOString(),
        });
        return {
          success: false,
          error: idToken.error,
        };
      }

      // Step 2: Get user profile from MongoDB
      const userResult = await this.userRepository.findByFirebaseUID(
        idToken.data.uid,
      );

      if (!userResult.success) {
        console.warn('[AuthService] Sign-in failed', {
          email: request.email,
          reason: 'User profile not found',
          firebaseUID: idToken.data.uid,
          error: userResult.error?.message,
          timestamp: new Date().toISOString(),
        });
        return {
          success: false,
          error: new Error('User profile not found. Please contact support.'),
        };
      }

      if (!userResult.data) {
        console.warn('[AuthService] Sign-in failed', {
          email: request.email,
          reason: 'User profile not found',
          timestamp: new Date().toISOString(),
        });
        return {
          success: false,
          error: new Error('User profile not found. Please contact support.'),
        };
      }

      // Step 3: Create session cookie
      const sessionCookie = await this.firebaseAuth.createSessionCookie(
        idToken.data.idToken,
        { expiresIn: SESSION_EXPIRATION_MS },
      );

      // Log successful sign-in
      console.log('[AuthService] Sign-in successful', {
        email: request.email,
        uid: idToken.data.uid,
        timestamp: new Date().toISOString(),
      });

      // Step 4: Return sign-in response
      return {
        success: true,
        data: {
          sessionCookie,
          expiresIn: SESSION_EXPIRATION_MS,
          user: {
            id: '', // Set by repository
            firebaseUid: userResult.data.firebaseUID,
            email: userResult.data.email.value,
            firstName: userResult.data.firstName,
            lastName: userResult.data.lastName,
            role: userResult.data.role,
            status: userResult.data.status,
          },
        },
      };
    } catch (error) {
      console.warn('[AuthService] Sign-in failed', {
        email: request.email,
        reason: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  /**
   * Verify user credentials with Firebase REST API
   *
   * Firebase Admin SDK doesn't support password verification directly,
   * so we use the Firebase REST API to sign in and get an ID token.
   *
   * @param email - User email
   * @param password - User password
   * @returns ID token and user UID or error
   */
  private async verifyCredentialsWithFirebase(
    email: string,
    password: string,
  ): Promise<Result<{ idToken: string; uid: string }, Error>> {
    try {
      // Build the Firebase REST API URL
      // For emulator, use emulator endpoint; for production, use production endpoint
      const baseUrl = this.firebaseAuthEmulatorHost
        ? `http://${this.firebaseAuthEmulatorHost}/identitytoolkit.googleapis.com/v1`
        : 'https://identitytoolkit.googleapis.com/v1';

      const url = `${baseUrl}/accounts:signInWithPassword?key=${this.firebaseApiKey}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          returnSecureToken: true,
        }),
      });

      // Firebase REST API response type
      interface FirebaseAuthResponse {
        idToken?: string;
        localId?: string;
        error?: {
          message?: string;
        };
      }

      const data = (await response.json()) as FirebaseAuthResponse;

      if (!response.ok) {
        const errorMessage = data.error?.message || 'Authentication failed';

        // Map Firebase error codes to user-friendly messages
        if (
          errorMessage.includes('INVALID_PASSWORD') ||
          errorMessage.includes('EMAIL_NOT_FOUND') ||
          errorMessage.includes('INVALID_LOGIN_CREDENTIALS')
        ) {
          return {
            success: false,
            error: new Error('Invalid email or password'),
          };
        }

        if (errorMessage.includes('USER_DISABLED')) {
          return {
            success: false,
            error: new Error(
              'Account has been disabled. Please contact support.',
            ),
          };
        }

        if (errorMessage.includes('TOO_MANY_ATTEMPTS')) {
          return {
            success: false,
            error: new Error(
              'Too many failed attempts. Please try again later.',
            ),
          };
        }

        return {
          success: false,
          error: new Error('Authentication failed. Please try again.'),
        };
      }

      // Validate required fields are present
      if (!data.idToken || !data.localId) {
        return {
          success: false,
          error: new Error('Invalid authentication response'),
        };
      }

      return {
        success: true,
        data: {
          idToken: data.idToken,
          uid: data.localId,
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
   * Create a new user with Firebase REST API
   *
   * Used for emulator compatibility. The Admin SDK's createUser doesn't
   * set up password authentication properly for REST API sign-in in the emulator.
   *
   * @param email - User email
   * @param password - User password
   * @returns User UID or error
   */
  private async createUserWithRestApi(
    email: string,
    password: string,
  ): Promise<Result<{ uid: string }, Error>> {
    try {
      // Build the Firebase REST API URL for sign-up
      const baseUrl = this.firebaseAuthEmulatorHost
        ? `http://${this.firebaseAuthEmulatorHost}/identitytoolkit.googleapis.com/v1`
        : 'https://identitytoolkit.googleapis.com/v1';

      const url = `${baseUrl}/accounts:signUp?key=${this.firebaseApiKey}`;
      console.log('[AuthService] Firebase REST API URL:', {
        baseUrl,
        url: url.replace(this.firebaseApiKey, 'API_KEY_REDACTED'),
      });

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          returnSecureToken: true,
        }),
      });

      console.log(
        '[AuthService] Firebase REST API response status:',
        response.status,
      );

      // Firebase REST API response type
      interface FirebaseSignUpResponse {
        idToken?: string;
        localId?: string;
        error?: {
          message?: string;
          code?: string;
        };
      }

      const data = (await response.json()) as FirebaseSignUpResponse;
      console.log('[AuthService] Firebase REST API response data:', {
        ...data,
        idToken: data.idToken ? 'present' : 'missing',
      });

      if (!response.ok) {
        const errorMessage = data.error?.message || 'Failed to create account';
        console.error('[AuthService] Firebase error response:', {
          status: response.status,
          error: data.error,
          message: errorMessage,
        });

        // Map Firebase error codes to user-friendly messages
        if (errorMessage.includes('EMAIL_EXISTS')) {
          console.log('[AuthService] Email already exists');
          return {
            success: false,
            error: new Error('An account with this email already exists'),
          };
        }

        if (errorMessage.includes('WEAK_PASSWORD')) {
          console.log('[AuthService] Weak password');
          return {
            success: false,
            error: new Error(
              'Password is too weak. Please use a stronger password.',
            ),
          };
        }

        if (errorMessage.includes('INVALID_EMAIL')) {
          console.log('[AuthService] Invalid email');
          return {
            success: false,
            error: new Error('Invalid email address'),
          };
        }

        console.error('[AuthService] Unknown Firebase error:', errorMessage);
        return {
          success: false,
          error: new Error(`Firebase error: ${errorMessage}`),
        };
      }

      // Validate required fields are present
      if (!data.localId) {
        console.error('[AuthService] Firebase response missing localId');
        return {
          success: false,
          error: new Error('Invalid sign-up response: missing user ID'),
        };
      }

      console.log('[AuthService] Firebase user created successfully:', {
        uid: data.localId,
      });
      return {
        success: true,
        data: {
          uid: data.localId,
        },
      };
    } catch (error) {
      console.error(
        '[AuthService] Firebase REST API error:',
        error instanceof Error ? error.message : String(error),
      );
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  /**
   * Sign out user by revoking their Firebase refresh tokens
   *
   * This invalidates all existing sessions for the user, ensuring
   * any session cookies become invalid.
   *
   * @param sessionCookie - Firebase session cookie to identify the user
   * @returns Success or error
   */
  async signOut(sessionCookie: string): Promise<Result<void, Error>> {
    try {
      // Verify session cookie to get user UID
      const decodedClaims = await this.firebaseAuth.verifySessionCookie(
        sessionCookie,
        false, // Don't check if revoked since we're about to revoke
      );

      // Revoke all refresh tokens for this user
      // This invalidates all existing sessions
      await this.firebaseAuth.revokeRefreshTokens(decodedClaims.uid);

      console.log('[AuthService] Sign-out successful', {
        userId: decodedClaims.uid,
        timestamp: new Date().toISOString(),
      });

      return { success: true, data: undefined };
    } catch (error) {
      // Even if revocation fails (e.g., invalid cookie), we consider sign-out successful
      // The cookie will be cleared client-side anyway
      console.warn('[AuthService] Sign-out token revocation failed', {
        reason: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      });
      return { success: true, data: undefined };
    }
  }

  /**
   * Get session data from session cookie
   *
   * Validates the session cookie and retrieves the user profile.
   * Used for session validation on protected routes.
   *
   * @param sessionCookie - Firebase session cookie
   * @returns User profile or error
   */
  async getSession(
    sessionCookie: string,
  ): Promise<Result<UserProfileResponse, Error>> {
    try {
      // Step 1: Verify session cookie with Firebase
      const decodedClaims = await this.firebaseAuth.verifySessionCookie(
        sessionCookie,
        true, // Check if revoked
      );

      // Step 2: Get user profile from MongoDB
      const userResult = await this.userRepository.findByFirebaseUID(
        decodedClaims.uid,
      );

      if (!userResult.success || !userResult.data) {
        return {
          success: false,
          error: new Error('User profile not found'),
        };
      }

      // Step 3: Return user profile
      return {
        success: true,
        data: this.mapUserToResponse(userResult.data),
      };
    } catch {
      return {
        success: false,
        error: new Error('Invalid or expired session. Please sign in again.'),
      };
    }
  }
}
