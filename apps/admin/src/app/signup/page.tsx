'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Input,
  Button,
  PeopleFlowLogo,
} from '@my-workspace/ui';
import { signup } from '@/lib/auth';

/**
 * Signup page
 * Allows new users to create an account via Firebase
 */
export default function SignupPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Check password confirmation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    console.log('[signup-page] Form submitted:', { email: formData.email });

    try {
      const result = await signup({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
      });

      console.log('[signup-page] Signup result:', {
        success: result.success,
        error: result.error,
      });

      if (result.success) {
        // Show warning if auto-signin failed but account was created
        if (result.error) {
          console.warn('Signup warning:', result.error);
        }
        console.log('[signup-page] Redirecting to /profile');
        router.push('/profile');
        router.refresh();
      } else {
        console.error('[signup-page] Signup failed:', result.error);
        setError(result.error || 'Signup failed');
        setIsLoading(false);
      }
    } catch (err) {
      console.error('[signup-page] Signup exception:', err);
      setError(
        err instanceof Error ? err.message : 'An unexpected error occurred',
      );
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/50 p-4">
      {/* PeopleFlow Branding */}
      <PeopleFlowLogo href="http://localhost:3000" size="lg" className="mb-8" />

      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle id="signup-title" className="text-2xl font-bold">
            Create an account
          </CardTitle>
          <CardDescription id="signup-description">
            Enter your information to get started
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit}
            className="space-y-4"
            aria-labelledby="signup-title"
            aria-describedby="signup-description"
            aria-busy={isLoading}
          >
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  name="firstName"
                  placeholder="John"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'signup-error' : undefined}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  name="lastName"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'signup-error' : undefined}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="john.doe@example.com"
                value={formData.email}
                onChange={handleChange}
                required
                disabled={isLoading}
                aria-invalid={!!error}
                aria-describedby={error ? 'signup-error' : undefined}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="8+ chars, uppercase, lowercase, number, special"
                value={formData.password}
                onChange={handleChange}
                required
                disabled={isLoading}
                aria-invalid={!!error}
                aria-describedby={error ? 'signup-error' : undefined}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                disabled={isLoading}
                aria-invalid={!!error}
                aria-describedby={error ? 'signup-error' : undefined}
              />
            </div>

            {error && (
              <div
                id="signup-error"
                role="alert"
                aria-live="polite"
                className="text-sm text-destructive bg-destructive/10 p-3 rounded-md"
              >
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
              aria-busy={isLoading}
            >
              {isLoading ? 'Creating account...' : 'Create account'}
            </Button>

            <div className="text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/login" className="text-primary underline">
                Sign in
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
