import { User } from '../entities/user.entity';
import { Result } from '../types/result';

export interface UserFilter {
  role?: string;
  status?: string;
  search?: string; // Search in firstName, lastName, email
}

export interface PaginationOptions {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UserRepository {
  /**
   * Create a new user profile in MongoDB
   */
  create(user: User): Promise<Result<User>>;

  /**
   * Find user by Firebase UID (most common lookup)
   */
  findByFirebaseUID(firebaseUID: string): Promise<Result<User | null>>;

  /**
   * Find user by email address
   */
  findByEmail(email: string): Promise<Result<User | null>>;

  /**
   * Update existing user profile
   */
  update(user: User): Promise<Result<User>>;

  /**
   * Find all users with optional filtering and pagination
   */
  findAll(
    filter?: UserFilter,
    pagination?: PaginationOptions
  ): Promise<Result<PaginatedResult<User>>>;

  /**
   * Check if a user exists by Firebase UID
   */
  exists(firebaseUID: string): Promise<Result<boolean>>;

  /**
   * Delete user profile (hard delete - use with caution)
   */
  delete(firebaseUID: string): Promise<Result<void>>;
}
