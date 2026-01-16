import { RBACRole } from '../entities/rbac-role.entity';
import { Result } from '../types/result';

export interface RBACRepository {
  /**
   * Find role by roleName (primary lookup)
   */
  findByRoleName(roleName: string): Promise<Result<RBACRole | null>>;

  /**
   * Find all roles
   */
  findAll(): Promise<Result<RBACRole[]>>;

  /**
   * Create a new role
   */
  create(role: RBACRole): Promise<Result<RBACRole>>;

  /**
   * Update existing role
   */
  update(role: RBACRole): Promise<Result<RBACRole>>;

  /**
   * Delete role by roleName
   * Should fail if there are users assigned to this role
   */
  delete(roleName: string): Promise<Result<void>>;

  /**
   * Check if a role exists
   */
  exists(roleName: string): Promise<Result<boolean>>;

  /**
   * Count users assigned to a specific role
   * Used to prevent deleting roles with assigned users
   */
  countUsersWithRole(roleName: string): Promise<Result<number>>;
}
