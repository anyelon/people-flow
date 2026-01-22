import { get, post, patch, ApiError } from './base-client';

export interface Permission {
  entity: string;
  operations: Array<'read' | 'write' | 'list' | 'delete'>;
}

export interface RoleData {
  roleName: string;
  displayName: string;
  description: string;
  permissions: Permission[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoleData {
  roleName: string;
  displayName: string;
  description?: string;
  permissions: Permission[];
}

export interface UpdateRoleData {
  displayName?: string;
  description?: string;
  permissions?: Permission[];
}

export interface RoleResult {
  success: boolean;
  role?: RoleData;
  error?: string;
}

export interface RolesResult {
  success: boolean;
  roles?: RoleData[];
  error?: string;
}

export async function getRoles(): Promise<RolesResult> {
  try {
    const roles = await get<RoleData[]>('/api/rbac/roles');
    return { success: true, roles };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to load roles',
    };
  }
}

export async function getRole(roleName: string): Promise<RoleResult> {
  try {
    const role = await get<RoleData>(`/api/rbac/roles/${roleName}`);
    return { success: true, role };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to load role',
    };
  }
}

export async function createRole(
  roleData: CreateRoleData,
): Promise<RoleResult> {
  try {
    const role = await post<RoleData>('/api/rbac/roles', roleData);
    return { success: true, role };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create role',
    };
  }
}

export async function updateRole(
  roleName: string,
  updates: UpdateRoleData,
): Promise<RoleResult> {
  try {
    const role = await patch<RoleData>(`/api/rbac/roles/${roleName}`, updates);
    return { success: true, role };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update role',
    };
  }
}

export { ApiError };
