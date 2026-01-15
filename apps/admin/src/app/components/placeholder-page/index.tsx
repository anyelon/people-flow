import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@my-workspace/ui';
import { LucideIcon } from 'lucide-react';

/**
 * Placeholder page component
 * Used for future admin modules
 */
export interface PlaceholderPageProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

export function PlaceholderPage({ title, description, icon: Icon }: Readonly<PlaceholderPageProps>) {
  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card">
        <div className="container py-6">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
      </div>

      <div className="container py-8">
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Icon className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-2xl">Coming Soon</CardTitle>
            <CardDescription className="text-base">
              This module is currently under development and will be available soon.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center text-sm text-muted-foreground">
            <p>
              Check back later for updates, or contact your administrator for more
              information about this feature.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
