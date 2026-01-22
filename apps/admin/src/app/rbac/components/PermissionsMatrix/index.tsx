'use client';

import { useEffect, useState } from 'react';
import { Save, Loader2, AlertCircle } from 'lucide-react';
import { Button, Card } from '@my-workspace/ui';
import {
  getRoles,
  updateRole,
  RoleData,
  Permission,
} from '../../../../lib/api-client/rbac-client';

interface PermissionState {
  [roleName: string]: {
    [entityOperation: string]: boolean;
  };
}

const ENTITIES = ['users', 'profiles', 'rbac'];
const OPERATIONS = ['read', 'write', 'list', 'delete'];

/**
 * Permissions Matrix Component
 * Interactive table for managing role permissions
 *
 * Features:
 * - Visual matrix of roles × (entities × operations)
 * - Toggle permissions with checkboxes
 * - Save button to persist changes
 * - Visual indication of unsaved changes
 * - Admin role protection warning
 */
export function PermissionsMatrix() {
  const [roles, setRoles] = useState<RoleData[]>([]);
  const [permissionState, setPermissionState] = useState<PermissionState>({});
  const [initialState, setInitialState] = useState<PermissionState>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Load roles and initialize permission state
  useEffect(() => {
    async function loadRoles() {
      setIsLoading(true);
      setError(null);

      try {
        const result = await getRoles();

        if (!result.success || !result.roles) {
          setError(result.error || 'Failed to load roles');
          return;
        }

        setRoles(result.roles);

        // Initialize permission state from fetched roles
        const state: PermissionState = {};
        result.roles.forEach((role) => {
          state[role.roleName] = {};
          ENTITIES.forEach((entity) => {
            OPERATIONS.forEach((operation) => {
              const key = `${entity}:${operation}`;
              const hasPermission = role.permissions.some(
                (perm) =>
                  perm.entity === entity &&
                  perm.operations.includes(
                    operation as 'read' | 'write' | 'list' | 'delete',
                  ),
              );
              state[role.roleName][key] = hasPermission;
            });
          });
        });

        setPermissionState(state);
        setInitialState(JSON.parse(JSON.stringify(state)));
      } catch {
        setError('Failed to load roles. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }

    loadRoles();
  }, []);

  // Check if there are unsaved changes
  const hasUnsavedChanges =
    JSON.stringify(permissionState) !== JSON.stringify(initialState);

  // Toggle a permission
  function togglePermission(roleName: string, entityOperation: string) {
    setPermissionState((prev) => ({
      ...prev,
      [roleName]: {
        ...prev[roleName],
        [entityOperation]: !prev[roleName][entityOperation],
      },
    }));
    setSaveSuccess(false);
  }

  // Convert permission state to Permission[] format
  function stateToPermissions(roleName: string): Permission[] {
    const permissions: {
      [entity: string]: Array<'read' | 'write' | 'list' | 'delete'>;
    } = {};

    Object.entries(permissionState[roleName] || {}).forEach(
      ([key, enabled]) => {
        if (enabled) {
          const [entity, operation] = key.split(':');
          if (!permissions[entity]) {
            permissions[entity] = [];
          }
          permissions[entity].push(
            operation as 'read' | 'write' | 'list' | 'delete',
          );
        }
      },
    );

    return Object.entries(permissions).map(([entity, operations]) => ({
      entity,
      operations,
    }));
  }

  // Save all changes
  async function handleSave() {
    setIsSaving(true);
    setError(null);
    setSaveSuccess(false);

    try {
      // Update each role that has changes
      for (const role of roles) {
        const currentPermissions = stateToPermissions(role.roleName);
        const hasChanges =
          JSON.stringify(currentPermissions.sort()) !==
          JSON.stringify(role.permissions.sort());

        if (hasChanges) {
          const result = await updateRole(role.roleName, {
            permissions: currentPermissions,
          });

          if (!result.success) {
            setError(result.error || `Failed to update ${role.roleName} role`);
            return;
          }
        }
      }

      // Update initial state to match current state
      setInitialState(JSON.parse(JSON.stringify(permissionState)));
      setSaveSuccess(true);

      // Reload roles to get updated data
      const result = await getRoles();
      if (result.success && result.roles) {
        setRoles(result.roles);
      }

      // Clear success message after 3 seconds
      setTimeout(() => {
        setSaveSuccess(false);
      }, 3000);
    } catch {
      setError('Failed to save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <Card className="p-8">
        <div className="flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">
            Loading roles and permissions...
          </span>
        </div>
      </Card>
    );
  }

  if (error && !roles.length) {
    return (
      <Card className="p-8">
        <div className="flex items-center justify-center text-destructive">
          <AlertCircle className="h-8 w-8" />
          <span className="ml-3">{error}</span>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Instructions */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-2">Role Permissions Matrix</h2>
        <p className="text-sm text-muted-foreground">
          Toggle the checkboxes below to grant or revoke permissions for each
          role. Changes are not saved until you click the Save Changes button.
          The system will prevent removing admin permissions if it would leave
          no administrators.
        </p>
      </Card>

      {/* Error message */}
      {error && (
        <Card className="border-destructive bg-destructive/10 p-4">
          <div className="flex items-center text-destructive">
            <AlertCircle className="h-5 w-5 mr-2" />
            <span>{error}</span>
          </div>
        </Card>
      )}

      {/* Success message */}
      {saveSuccess && (
        <Card className="border-green-600 bg-green-50 p-4">
          <div className="flex items-center text-green-700">
            <AlertCircle className="h-5 w-5 mr-2" />
            <span>Permissions updated successfully!</span>
          </div>
        </Card>
      )}

      {/* Permissions Matrix */}
      <Card className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b">
                <th className="px-4 py-3 text-left font-semibold">Role</th>
                {ENTITIES.map((entity) =>
                  OPERATIONS.map((operation) => (
                    <th
                      key={`${entity}:${operation}`}
                      className="px-2 py-3 text-center text-sm font-medium"
                      title={`${entity} - ${operation}`}
                    >
                      <div className="flex flex-col items-center">
                        <span className="text-xs text-muted-foreground">
                          {entity}
                        </span>
                        <span className="text-xs">{operation}</span>
                      </div>
                    </th>
                  )),
                )}
              </tr>
            </thead>
            <tbody>
              {roles.map((role) => (
                <tr key={role.roleName} className="border-b hover:bg-muted/50">
                  <td className="px-4 py-4">
                    <div>
                      <div className="font-medium">{role.displayName}</div>
                      <div className="text-xs text-muted-foreground">
                        {role.description}
                      </div>
                    </div>
                  </td>
                  {ENTITIES.map((entity) =>
                    OPERATIONS.map((operation) => {
                      const key = `${entity}:${operation}`;
                      const isChecked =
                        permissionState[role.roleName]?.[key] || false;

                      return (
                        <td key={key} className="px-2 py-4 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() =>
                              togglePermission(role.roleName, key)
                            }
                            className="h-4 w-4 cursor-pointer rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary focus:ring-offset-2"
                            aria-label={`${role.roleName} - ${entity} ${operation}`}
                          />
                        </td>
                      );
                    }),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Save Button */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {hasUnsavedChanges && (
            <span className="text-amber-600">You have unsaved changes</span>
          )}
        </div>
        <Button
          onClick={handleSave}
          disabled={!hasUnsavedChanges || isSaving}
          size="lg"
        >
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
