import { RBACRole } from '../entities/rbac-role.entity';
import { Result } from '../types/result';

/**
 * Repository interface for RBAC role persistence
 *
 * Defines the contract for RBAC data access operations. Implementations
 * should use lowercase role names for all lookups and comparisons.
 *
 * @example
 * ```typescript
 * const repository: RBACRepository = new MongoRBACRepository(db);
 * const result = await repository.findByRoleName('admin');
 * if (result.success) {
 *   console.log('Admin role:', result.data);
 * }
 * ```
 */
export interface RBACRepository {
  /**
   * Find role by roleName (primary lookup)
   *
   * Performs case-sensitive lookup using lowercase role name.
   * Returns null if role doesn't exist.
   *
   * @param roleName - The role name (should be lowercase)
   * @returns Result containing RBACRole or null if not found
   *
   * @example
   * ```typescript
   * const result = await repository.findByRoleName('admin');
   * if (result.success && result.data) {
   *   console.log('Permissions:', result.data.permissions);
   * }
   * ```
   */
  findByRoleName(roleName: string): Promise<Result<RBACRole | null>>;

  /**
   * Find all roles in the system
   *
   * Returns all roles without filtering. Use for listing roles
   * in admin UI or permission checks.
   *
   * @returns Result containing array of all RBACRole entities
   *
   * @example
   * ```typescript
   * const result = await repository.findAll();
   * if (result.success) {
   *   console.log('Total roles:', result.data.length);
   * }
   * ```
   */
  findAll(): Promise<Result<RBACRole[]>>;

  /**
   * Create a new role
   *
   * Persists a new RBAC role. Should enforce uniqueness constraint
   * on roleName to prevent duplicates.
   *
   * @param role - The RBACRole entity to create
   * @returns Result containing the created RBACRole with timestamps
   *
   * @example
   * ```typescript
   * const roleResult = RBACRole.create({
   *   roleName: 'editor',
   *   displayName: 'Content Editor',
   *   description: 'Can edit content',
   *   permissions: [{ entity: 'posts', operations: ['read', 'write'] }]
   * });
   *
   * if (roleResult.success) {
   *   const result = await repository.create(roleResult.data);
   * }
   * ```
   */
  create(role: RBACRole): Promise<Result<RBACRole>>;

  /**
   * Update existing role
   *
   * Updates an existing role identified by roleName. Only updates
   * modifiable fields (displayName, description, permissions).
   * RoleName and timestamps are immutable.
   *
   * @param role - The RBACRole entity with updated values
   * @returns Result containing the updated RBACRole
   *
   * @example
   * ```typescript
   * const existing = await repository.findByRoleName('editor');
   * if (existing.success && existing.data) {
   *   const updated = existing.data.updatePermissions([
   *     { entity: 'posts', operations: ['read', 'write', 'delete'] }
   *   ]);
   *   if (updated.success) {
   *     await repository.update(updated.data);
   *   }
   * }
   * ```
   */
  update(role: RBACRole): Promise<Result<RBACRole>>;

  /**
   * Delete role by roleName
   *
   * Removes a role from the system. Should fail if there are users
   * assigned to this role to prevent orphaned user references.
   *
   * @param roleName - The role name to delete (case-sensitive, lowercase)
   * @returns Result<void> - Success with no data, or error if role has users
   *
   * @example
   * ```typescript
   * const userCount = await repository.countUsersWithRole('editor');
   * if (userCount.success && userCount.data === 0) {
   *   const result = await repository.delete('editor');
   * }
   * ```
   */
  delete(roleName: string): Promise<Result<void>>;

  /**
   * Check if a role exists
   *
   * Fast existence check without retrieving full role data.
   * Useful for validation before role creation.
   *
   * @param roleName - The role name to check (case-sensitive, lowercase)
   * @returns Result<boolean> - true if role exists, false otherwise
   *
   * @example
   * ```typescript
   * const exists = await repository.exists('admin');
   * if (exists.success && !exists.data) {
   *   // Role doesn't exist, safe to create
   * }
   * ```
   */
  exists(roleName: string): Promise<Result<boolean>>;

  /**
   * Count users assigned to a specific role
   *
   * Returns the number of users with the given role. Used to prevent
   * deleting roles that are still in use and for admin protection logic.
   *
   * @param roleName - The role name to count (case-sensitive, lowercase)
   * @returns Result<number> - Count of users with this role (0 if none)
   *
   * @example
   * ```typescript
   * const adminCount = await repository.countUsersWithRole('admin');
   * if (adminCount.success && adminCount.data === 1) {
   *   // Only 1 admin exists, prevent removing admin permissions
   * }
   * ```
   */
  countUsersWithRole(roleName: string): Promise<Result<number>>;
}
