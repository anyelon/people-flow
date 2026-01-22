/**
 * Profile Content Client Component
 *
 * Contains the interactive tabs and sections for the profile page.
 * Receives user data from Server Component parent.
 */

'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@my-workspace/ui';
import { PersonalSection } from '../components/profile/personal-section';
import { ProfessionalSection } from '../components/profile/professional-section';
import { PreferencesSection } from '../components/profile/preferences-section';
import { SecuritySection } from '../components/profile/security-section';
import type { UserProfile } from '@/lib/api-client';

interface ProfileContentProps {
  initialUser: UserProfile;
}

export function ProfileContent({ initialUser }: ProfileContentProps) {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container py-6">
          <h1 className="text-3xl font-bold">User Profile</h1>
          <p className="text-muted-foreground">
            Manage your personal information, professional details, and account
            settings.
          </p>
        </div>
      </div>

      {/* Profile Tabs */}
      <div className="container py-8">
        <Tabs defaultValue="personal" className="w-full">
          <TabsList className="grid w-full grid-cols-4 lg:w-[600px]">
            <TabsTrigger value="personal">Personal</TabsTrigger>
            <TabsTrigger value="professional">Professional</TabsTrigger>
            <TabsTrigger value="preferences">Preferences</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          <TabsContent value="personal" className="mt-6">
            <PersonalSection initialUser={initialUser} />
          </TabsContent>

          <TabsContent value="professional" className="mt-6">
            <ProfessionalSection />
          </TabsContent>

          <TabsContent value="preferences" className="mt-6">
            <PreferencesSection />
          </TabsContent>

          <TabsContent value="security" className="mt-6">
            <SecuritySection />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
