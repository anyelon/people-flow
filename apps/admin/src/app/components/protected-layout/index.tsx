'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import type { User } from '@/lib/auth-types';
import { LeftNav } from '../left-nav';

/**
 * Protected layout wrapper
 * Checks authentication and includes left navigation for authenticated pages
 */
export function ProtectedLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const [isChecking, setIsChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Reset checking state when pathname changes to avoid showing stale UI
    setIsChecking(true);

    const checkAuth = async () => {
      const publicPaths = ['/login', '/signup'];
      const isPublicPath = publicPaths.includes(pathname);

      try {
        const currentUser = await getCurrentUser();

        if (!currentUser && !isPublicPath) {
          router.push('/login');
        } else if (currentUser && isPublicPath) {
          router.push('/');
        } else {
          setUser(currentUser);
          setIsAuthenticated(!!currentUser);
          setIsChecking(false);
        }
      } catch {
        // On error, redirect to login for protected pages
        if (!isPublicPath) {
          router.push('/login');
        } else {
          setIsChecking(false);
        }
      }
    };

    checkAuth();
  }, [router, pathname]);

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Public pages (login, signup) - no navigation
  if (!isAuthenticated) {
    return <>{children}</>;
  }

  // Authenticated pages - with left navigation
  return (
    <div className="flex h-screen overflow-hidden">
      <LeftNav user={user} />
      <main className="flex-1 overflow-y-auto lg:ml-64">{children}</main>
    </div>
  );
}
