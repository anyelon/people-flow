'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Database,
  UserPlus,
  FileText,
  DollarSign,
  UserCircle,
  UserCheck,
  BookOpen,
  Settings,
  Users as TeamIcon,
  LogOut,
  Menu,
  X,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { logout } from '@/lib/auth';
import type { User } from '@/lib/auth-types';
import { useState, useEffect } from 'react';
import { Button, PeopleFlowLogo } from '@my-workspace/ui';

const navItems = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Admin Panel', href: '/admin-panel', icon: Settings },
  {
    name: 'Application Tracking',
    href: '/application-tracking',
    icon: FileText,
  },
  { name: 'Candidate Pool', href: '/candidate-pool', icon: Database },
  { name: 'Enrollment', href: '/enrollment', icon: UserPlus },
  { name: 'Invoices', href: '/invoices', icon: FileText },
  { name: 'Jobs', href: '/jobs', icon: Briefcase },
  { name: 'My Account', href: '/profile', icon: UserCircle },
  { name: 'Pay', href: '/pay', icon: DollarSign },
  { name: 'People', href: '/people', icon: Users },
  {
    name: 'RBAC Management',
    href: '/rbac',
    icon: Shield,
    adminOnly: true,
  },
  { name: 'Recruiter Status', href: '/recruiter-status', icon: UserCheck },
  { name: 'Skill Index', href: '/skill-index', icon: BookOpen },
  { name: 'System', href: '/system', icon: Settings },
  { name: 'Team Dashboard', href: '/team-dashboard', icon: TeamIcon },
];

interface LeftNavProps {
  user: User | null;
}

/**
 * Left navigation component
 * Displays main navigation menu and logout button
 */
export function LeftNav({ user }: LeftNavProps) {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      // Use window.location for hard redirect to ensure session is fully cleared
      window.location.href = '/login';
    } catch {
      // Even on error, redirect to login
      window.location.href = '/login';
    }
  };

  const toggleMobile = () => {
    setIsMobileOpen(!isMobileOpen);
  };

  // Keyboard navigation: Close mobile menu with Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileOpen) {
        setIsMobileOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileOpen]);

  return (
    <>
      {/* Mobile menu button */}
      <Button
        variant="outline"
        size="icon"
        className="fixed top-4 left-4 z-50 lg:hidden"
        onClick={toggleMobile}
        aria-label={isMobileOpen ? 'Close menu' : 'Open menu'}
        title={isMobileOpen ? 'Close menu (Esc)' : 'Open menu'}
      >
        {isMobileOpen ? (
          <X className="h-5 w-5" />
        ) : (
          <Menu className="h-5 w-5" />
        )}
      </Button>

      {/* Overlay for mobile */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={toggleMobile}
        />
      )}

      {/* Navigation sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-40 h-screen w-64 bg-card border-r flex flex-col transition-transform lg:translate-x-0',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Header */}
        <div className="p-6 border-b">
          <PeopleFlowLogo href="http://localhost:3000" size="md" />
          {user && (
            <p className="text-sm text-muted-foreground mt-2">
              {user.firstName} {user.lastName}
            </p>
          )}
        </div>

        {/* Navigation items */}
        <nav
          className="flex-1 overflow-y-auto p-4"
          role="navigation"
          aria-label="Main navigation"
        >
          <div className="space-y-1">
            {navItems
              .filter((item) => {
                // Filter out admin-only items if user is not an admin
                if (item.adminOnly) {
                  return user?.role === 'admin';
                }
                return true;
              })
              .map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'text-foreground hover:bg-muted',
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {item.name}
                  </Link>
                );
              })}
          </div>
        </nav>

        {/* Logout button */}
        <div className="p-4 border-t">
          <button
            name="logout"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-destructive hover:bg-destructive/10 w-full transition-colors disabled:opacity-50"
            aria-label="Logout from account"
          >
            <LogOut className="h-5 w-5" />
            {isLoggingOut ? 'Logging out...' : 'Logout'}
          </button>
        </div>
      </aside>
    </>
  );
}
