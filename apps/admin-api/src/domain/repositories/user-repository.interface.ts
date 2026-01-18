import { User } from '../entities/user.entity';
import { Result } from '../types/result';

/**
 * Filter options for querying users
 */
export interface UserFilter {
  /** Filter by user role (admin, user, guest) */
  role?: string;
  /** Filter by account status (active, suspended, deleted) */
  status?: string;
  /** Search term to match against firstName, lastName, or email */
  search?: string;
}

/**
 * Pagination options for list queries
 */
export interface PaginationOptions {
  /** Page number (1-indexed) */
  page: number;
  /** Number of items per page */
  limit: number;
}

/**
 * Paginated result wrapper
 *
 * @template T - The entity type being paginated
 */
export interface PaginatedResult<T> {
  /** Array of entities for current page */
  data: T[];
  /** Total count of entities matching the filter */
  total: number;
  /** Current page number (1-indexed) */
  page: number;
  /** Items per page */
  limit: number;
  /** Total number of pages */
  totalPages: number;
}

/**
 * Repository interface for user profile persistence
 *
 * Defines the contract for user data access operations. Uses Firebase UID
 * as the primary identifier for user lookups.
 *
 * @example
 * ```typescript
 * const repository: UserRepository = new MongoUserRepository(db);
 * const result = await repository.findByFirebaseUID('abc123');
 * if (result.success && result.data) {
 *   console.log('User:', result.data.displayName);
 * }
 * ```
 */
export interface UserRepository {
  /**
   * Create a new user profile in MongoDB
   *
   * Persists a new user profile after Firebase user creation.
   * Should enforce uniqueness on firebaseUID and email.
   *
   * @param user - The User entity to create
   * @returns Result containing the created User with timestamps
   *
   * @example
   * ```typescript
   * const userResult = User.create({
   *   firebaseUID: 'abc123',
   *   email: Email.create('user@example.com').data!,
   *   firstName: 'John',
   *   lastName: 'Doe',
   *   role: 'user'
   * });
   *
   * if (userResult.success) {
   *   const result = await repository.create(userResult.data);
   * }
   * ```
   */
  create(user: User): Promise<Result<User>>;

  /**
   * Find user by Firebase UID (most common lookup)
   *
   * Primary lookup method for authenticated requests. Returns null
   * if user profile doesn't exist.
   *
   * @param firebaseUID - The Firebase user identifier
   * @returns Result containing User or null if not found
   *
   * @example
   * ```typescript
   * const result = await repository.findByFirebaseUID('abc123');
   * if (result.success && result.data) {
   *   console.log('User role:', result.data.role);
   * }
   * ```
   */
  findByFirebaseUID(firebaseUID: string): Promise<Result<User | null>>;

  /**
   * Find user by email address
   *
   * Secondary lookup for sign-in validation and duplicate checks.
   * Email should be normalized (lowercase, trimmed).
   *
   * @param email - The user's email address (normalized)
   * @returns Result containing User or null if not found
   *
   * @example
   * ```typescript
   * const result = await repository.findByEmail('user@example.com');
   * if (result.success && result.data) {
   *   console.log('User exists with UID:', result.data.firebaseUID);
   * }
   * ```
   */
  findByEmail(email: string): Promise<Result<User | null>>;

  /**
   * Update existing user profile
   *
   * Updates modifiable fields (firstName, lastName, avatarURL, metadata).
   * FirebaseUID, email, and createdAt are immutable.
   *
   * @param user - The User entity with updated values
   * @returns Result containing the updated User
   *
   * @example
   * ```typescript
   * const existing = await repository.findByFirebaseUID('abc123');
   * if (existing.success && existing.data) {
   *   const updated = existing.data.updateProfile({
   *     firstName: 'Jane',
   *     lastName: 'Smith'
   *   });
   *   if (updated.success) {
   *     await repository.update(updated.data);
   *   }
   * }
   * ```
   */
  update(user: User): Promise<Result<User>>;

  /**
   * Find all users with optional filtering and pagination
   *
   * Returns a paginated list of users. Supports filtering by role,
   * status, and text search across name/email fields.
   *
   * @param filter - Optional filter criteria (role, status, search)
   * @param pagination - Optional pagination (page, limit)
   * @returns Result containing PaginatedResult with users and metadata
   *
   * @example
   * ```typescript
   * const result = await repository.findAll(
   *   { role: 'admin', status: 'active' },
   *   { page: 1, limit: 20 }
   * );
   * if (result.success) {
   *   console.log(`Found ${result.data.total} admins`);
   *   console.log(`Page ${result.data.page} of ${result.data.totalPages}`);
   * }
   * ```
   */
  findAll(
    filter?: UserFilter,
    pagination?: PaginationOptions,
  ): Promise<Result<PaginatedResult<User>>>;

  /**
   * Check if a user exists by Firebase UID
   *
   * Fast existence check without retrieving full user data.
   * Useful for validation before operations.
   *
   * @param firebaseUID - The Firebase user identifier
   * @returns Result<boolean> - true if user exists, false otherwise
   *
   * @example
   * ```typescript
   * const exists = await repository.exists('abc123');
   * if (exists.success && exists.data) {
   *   // User profile exists
   * }
   * ```
   */
  exists(firebaseUID: string): Promise<Result<boolean>>;

  /**
   * Delete user profile (hard delete - use with caution)
   *
   * Permanently removes user profile from MongoDB. This does NOT
   * delete the Firebase user account. Consider soft delete (status
   * update) instead for audit trails.
   *
   * @param firebaseUID - The Firebase user identifier
   * @returns Result<void> - Success with no data, or error
   *
   * @example
   * ```typescript
   * // Hard delete (permanent)
   * const result = await repository.delete('abc123');
   *
   * // Soft delete (preferred)
   * const user = await repository.findByFirebaseUID('abc123');
   * if (user.success && user.data) {
   *   const updated = user.data.updateStatus('deleted');
   *   await repository.update(updated.data);
   * }
   * ```
   */
  delete(firebaseUID: string): Promise<Result<void>>;
}
