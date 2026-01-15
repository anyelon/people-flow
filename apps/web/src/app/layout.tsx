import type { Metadata, Viewport } from 'next';
import './global.css';
import { ThemeProvider } from '../components/layout/theme-provider';
import { Header } from '../components/layout/header';

export const metadata: Metadata = {
  title: 'PeopleFlow - Modern People Management for Growing Teams',
  description:
    'Streamline your HR processes with PeopleFlow. Manage employees, track performance, and build stronger teams with our intuitive people management platform.',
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
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Header />
          <main>{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
