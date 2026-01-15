import type { Metadata, Viewport } from 'next';
import './global.css';
import { ProtectedLayout } from './components/protected-layout';

export const metadata: Metadata = {
  title: 'PeopleFlow Admin - Dashboard',
  description:
    'Admin dashboard for PeopleFlow. Manage users, view analytics, and configure your people management platform.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ProtectedLayout>{children}</ProtectedLayout>
      </body>
    </html>
  );
}
