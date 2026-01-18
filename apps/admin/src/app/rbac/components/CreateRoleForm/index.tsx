'use client';

import { useState, useEffect, useRef } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { Button, Card, Input, Label } from '@my-workspace/ui';
import {
  createRole,
  type CreateRoleData,
  type Permission,
} from '@/lib/api-client/rbac-client';

interface CreateRoleFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

/**
 * CreateRoleForm Component
 *
 * Form for creating new RBAC roles with validation.
 *
 * Validation Rules (from FR-036e):
 * - Role name: alphanumeric + underscores, unique
 * - Display name: required, 1-100 characters
 * - Description: optional, max 500 characters
 * - Permissions: at least 1 permission required
 * - Entity: non-empty string
 * - Operations: at least 1 operation per permission
 */
export function CreateRoleForm({ onSuccess, onCancel }: CreateRoleFormProps) {
  const [roleName, setRoleName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [description, setDescription] = useState('');
  const [permissions, setPermissions] = useState<Permission[]>([
    { entity: '', operations: [] },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  // Refs for keyboard navigation
  const firstInputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const availableOperations: Array<'read' | 'write' | 'list' | 'delete'> = [
    'read',
    'write',
    'list',
    'delete',
  ];

  // Keyboard navigation: Focus first input on mount
  useEffect(() => {
    if (firstInputRef.current) {
      firstInputRef.current.focus();
    }
  }, []);

  // Keyboard navigation: Handle Escape key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSubmitting, onCancel]);

  // Focus trap: Keep focus within modal
  useEffect(() => {
    const handleFocusTrap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !modalRef.current) {
        return;
      }

      const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled])',
      );

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (e.shiftKey && document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      } else if (!e.shiftKey && document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleFocusTrap);
    return () => {
      document.removeEventListener('keydown', handleFocusTrap);
    };
  }, [isSubmitting]);

  // Handle background click to close modal
  const handleBackgroundClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isSubmitting) {
      onCancel();
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    // Role name validation (alphanumeric + underscores)
    if (!roleName.trim()) {
      errors.roleName = 'Role name is required';
    } else if (!/^[a-z0-9_]+$/.test(roleName)) {
      errors.roleName =
        'Role name must be lowercase alphanumeric with underscores only';
    } else if (roleName.length < 3 || roleName.length > 50) {
      errors.roleName = 'Role name must be 3-50 characters';
    }

    // Display name validation
    if (!displayName.trim()) {
      errors.displayName = 'Display name is required';
    } else if (displayName.length < 3 || displayName.length > 100) {
      errors.displayName = 'Display name must be 3-100 characters';
    }

    // Description validation
    if (description.length > 500) {
      errors.description = 'Description must be max 500 characters';
    }

    // Permissions validation
    if (permissions.length === 0) {
      errors.permissions = 'At least one permission is required';
    } else {
      const hasInvalidPermission = permissions.some(
        (perm) => !perm.entity.trim() || perm.operations.length === 0,
      );
      if (hasInvalidPermission) {
        errors.permissions =
          'Each permission must have an entity and at least one operation';
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddPermission = () => {
    setPermissions([...permissions, { entity: '', operations: [] }]);
  };

  const handleRemovePermission = (index: number) => {
    if (permissions.length > 1) {
      setPermissions(permissions.filter((_, i) => i !== index));
    }
  };

  const handleEntityChange = (index: number, entity: string) => {
    const updated = [...permissions];
    updated[index] = { ...updated[index], entity };
    setPermissions(updated);
  };

  const handleOperationToggle = (
    index: number,
    operation: 'read' | 'write' | 'list' | 'delete',
  ) => {
    const updated = [...permissions];
    const currentOps = updated[index].operations;

    if (currentOps.includes(operation)) {
      updated[index] = {
        ...updated[index],
        operations: currentOps.filter((op) => op !== operation),
      };
    } else {
      updated[index] = {
        ...updated[index],
        operations: [...currentOps, operation],
      };
    }

    setPermissions(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const roleData: CreateRoleData = {
        roleName: roleName.trim().toLowerCase(),
        displayName: displayName.trim(),
        description: description.trim(),
        permissions: permissions.filter(
          (perm) => perm.entity.trim() && perm.operations.length > 0,
        ),
      };

      const result = await createRole(roleData);

      if (result.success) {
        onSuccess();
      } else {
        setError(result.error || 'Failed to create role');
      }
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-role-title"
      onClick={handleBackgroundClick}
    >
      <Card
        ref={modalRef}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b p-6">
          <h2 id="create-role-title" className="text-2xl font-bold">
            Create New Role
          </h2>
          <Button
            variant="outline"
            size="icon"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-label="Close create role dialog"
            title="Close (Esc)"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-6"
          aria-busy={isSubmitting}
        >
          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="p-4 text-sm text-destructive bg-destructive/10 rounded-md"
            >
              {error}
            </div>
          )}

          {/* Role Name */}
          <div className="space-y-2">
            <Label htmlFor="roleName">
              Role Name <span className="text-destructive">*</span>
            </Label>
            <Input
              ref={firstInputRef}
              id="roleName"
              type="text"
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="e.g., content_editor"
              disabled={isSubmitting}
              className={validationErrors.roleName ? 'border-destructive' : ''}
              aria-invalid={!!validationErrors.roleName}
              aria-describedby={
                validationErrors.roleName
                  ? 'roleName-error role-name-hint'
                  : 'role-name-hint'
              }
            />
            {validationErrors.roleName && (
              <p
                id="roleName-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {validationErrors.roleName}
              </p>
            )}
            <p id="role-name-hint" className="text-sm text-muted-foreground">
              Lowercase alphanumeric with underscores (3-50 chars)
            </p>
          </div>

          {/* Display Name */}
          <div className="space-y-2">
            <Label htmlFor="displayName">
              Display Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g., Content Editor"
              disabled={isSubmitting}
              className={
                validationErrors.displayName ? 'border-destructive' : ''
              }
              aria-invalid={!!validationErrors.displayName}
              aria-describedby={
                validationErrors.displayName ? 'displayName-error' : undefined
              }
            />
            {validationErrors.displayName && (
              <p
                id="displayName-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {validationErrors.displayName}
              </p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of this role..."
              disabled={isSubmitting}
              rows={3}
              className={`w-full px-3 py-2 rounded-md border bg-background ${
                validationErrors.description ? 'border-destructive' : ''
              }`}
              aria-invalid={!!validationErrors.description}
              aria-describedby={
                validationErrors.description
                  ? 'description-error description-hint'
                  : 'description-hint'
              }
            />
            {validationErrors.description && (
              <p
                id="description-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {validationErrors.description}
              </p>
            )}
            <p
              id="description-hint"
              className="text-sm text-muted-foreground"
              aria-live="polite"
            >
              {description.length}/500 characters
            </p>
          </div>

          {/* Permissions */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>
                Permissions <span className="text-destructive">*</span>
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddPermission}
                disabled={isSubmitting}
                aria-label="Add a new permission to this role"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Permission
              </Button>
            </div>

            {validationErrors.permissions && (
              <p className="text-sm text-destructive" role="alert">
                {validationErrors.permissions}
              </p>
            )}

            <div className="space-y-4">
              {permissions.map((permission, index) => (
                <Card key={index} className="p-4">
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="flex-1">
                        <Label htmlFor={`entity-${index}`}>Entity</Label>
                        <Input
                          id={`entity-${index}`}
                          type="text"
                          value={permission.entity}
                          onChange={(e) =>
                            handleEntityChange(index, e.target.value)
                          }
                          placeholder="e.g., posts, users, files"
                          disabled={isSubmitting}
                        />
                      </div>
                      {permissions.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => handleRemovePermission(index)}
                          disabled={isSubmitting}
                          className="mt-6"
                          aria-label={`Remove permission ${index + 1}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>

                    <div>
                      <Label id={`operations-label-${index}`}>Operations</Label>
                      <div
                        className="flex gap-2 mt-2"
                        role="group"
                        aria-labelledby={`operations-label-${index}`}
                      >
                        {availableOperations.map((op) => (
                          <label
                            key={op}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={permission.operations.includes(op)}
                              onChange={() => handleOperationToggle(index, op)}
                              disabled={isSubmitting}
                              className="rounded"
                              aria-label={`${op} operation for permission ${index + 1}`}
                            />
                            <span className="text-sm">{op}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : 'Create Role'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
