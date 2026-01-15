'use client';

import * as React from 'react';
import { Button } from '@my-workspace/ui';

export interface WelcomeCardProps {
  title: string;
  description: string;
  onGetStarted?: () => void;
}

/**
 * WelcomeCard - A feature component that displays a welcome message
 * Demonstrates composition of UI library components
 */
export const WelcomeCard = React.forwardRef<HTMLDivElement, Readonly<WelcomeCardProps>>(
  ({ title, description, onGetStarted }, ref) => {
    return (
      <div
        ref={ref}
        className="bg-card rounded-lg border p-8 space-y-6"
        data-testid="welcome-card"
      >
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold">{title}</h2>
          <p className="text-muted-foreground">{description}</p>
        </div>

        {onGetStarted && (
          <div className="flex gap-4">
            <Button onClick={onGetStarted}>Get Started</Button>
            <Button variant="outline">Learn More</Button>
          </div>
        )}
      </div>
    );
  }
);

WelcomeCard.displayName = 'WelcomeCard';
