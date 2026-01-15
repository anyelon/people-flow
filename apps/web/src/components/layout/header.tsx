'use client';

import * as React from 'react';
import Link from 'next/link';
import { PeopleFlowLogo } from '@my-workspace/ui';

import { Button } from '../ui/button';
import { ThemeToggle } from './theme-toggle';
import { MobileMenu } from './mobile-menu';

const navItems = [
  { href: 'http://localhost:3001/login', label: 'Login', external: true },
  { href: '/find-job', label: 'Find a Job', external: false },
  { href: '/find-talent', label: 'Find Talent', external: false },
];

/**
 * Header component
 * Sticky navigation bar with logo, nav links, theme toggle, and mobile menu
 */
export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        {/* Logo */}
        <PeopleFlowLogo href="/" size="md" />

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6">
          {navItems.map((item) =>
            item.external ? (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <MobileMenu />
          <Button asChild className="hidden md:inline-flex">
            <a href="http://localhost:3001/signup">Get Started</a>
          </Button>
        </div>
      </div>
    </header>
  );
}
