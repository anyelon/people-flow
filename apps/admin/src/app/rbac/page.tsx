'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Plus } from 'lucide-react';
import { Button } from '@my-workspace/ui';
import { PermissionsMatrix } from './components/PermissionsMatrix';
import { CreateRoleForm } from './components/CreateRoleForm';
import { getProfile } from '../../lib/api-client/users-client';

/**
 * RBAC Management Page
 * Admin-only page for managing role-based access control permissions
 *
 * Features:
 * - View all roles and their permissions
 * - Modify role permissions through interactive matrix
 * - Admin protection (403 for non-admin users)
 * - Real-time permission updates
 */
export default function RBACPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    async function checkAuthorization() {
      try {
        const result = await getProfile();

        if (!result.success || !result.user) {
          // Not authenticated - redirect to sign-in
          router.push('/signin');
          return;
        }

        if (result.user.role !== 'admin') {
          // Not authorized - user is authenticated but not an admin
          setError(
            'Access denied. This page is only accessible to administrators.',
          );
          setIsAuthorized(false);
        } else {
          setIsAuthorized(true);
        }
      } catch {
        setError('Failed to verify authorization. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }

    checkAuthorization();
  }, [router]);

  const handleCreateSuccess = () => {
    setShowCreateForm(false);
    // Trigger refresh of PermissionsMatrix by updating key
    setRefreshKey((prev) => prev + 1);
  };

  const handleCreateCancel = () => {
    setShowCreateForm(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container flex items-center justify-center py-24">
          <div className="text-center">
            <Shield className="mx-auto h-12 w-12 animate-pulse text-primary" />
            <p className="mt-4 text-muted-foreground">
              Verifying authorization...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container flex items-center justify-center py-24">
          <div className="text-center">
            <Shield className="mx-auto h-12 w-12 text-destructive" />
            <h2 className="mt-4 text-2xl font-bold">Access Denied</h2>
            <p className="mt-2 text-muted-foreground">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-3xl font-bold">RBAC Management</h1>
                <p className="text-muted-foreground">
                  Manage role-based access control permissions across the system
                </p>
              </div>
            </div>
            <Button onClick={() => setShowCreateForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create New Role
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container py-8">
        <PermissionsMatrix key={refreshKey} />
      </div>

      {/* Create Role Form Modal */}
      {showCreateForm && (
        <CreateRoleForm
          onSuccess={handleCreateSuccess}
          onCancel={handleCreateCancel}
        />
      )}
    </div>
  );
}
