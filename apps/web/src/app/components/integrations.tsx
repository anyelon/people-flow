import { Cloud, Database, Mail, MessageSquare, Slack } from 'lucide-react';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card';

const integrations = [
  {
    icon: Slack,
    name: 'Slack',
    description:
      'Get notifications, approve requests, and celebrate milestones directly in Slack channels.',
    category: 'Communication',
  },
  {
    icon: Mail,
    name: 'Gmail & Outlook',
    description:
      'Sync calendars, send automated emails, and manage meeting invites seamlessly.',
    category: 'Email',
  },
  {
    icon: Database,
    name: 'Payroll Systems',
    description:
      'Connect with ADP, Gusto, and other payroll providers for automated data sync.',
    category: 'Payroll',
  },
  {
    icon: Cloud,
    name: 'Cloud Storage',
    description:
      'Store and access documents in Google Drive, Dropbox, or OneDrive.',
    category: 'Storage',
  },
  {
    icon: MessageSquare,
    name: 'Applicant Tracking',
    description:
      'Import new hires from Greenhouse, Lever, or your ATS of choice.',
    category: 'Recruiting',
  },
  {
    icon: Cloud,
    name: 'SSO Providers',
    description:
      'Single sign-on with Okta, Azure AD, Google Workspace, and more.',
    category: 'Security',
  },
];

/**
 * Integrations section component
 * Displays available integrations with logos and descriptions
 */
export function Integrations() {
  return (
    <section className="bg-muted/50">
      <div className="container py-20 md:py-32">
        <div className="flex flex-col items-center gap-4 text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            Integrations That Work Together
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl">
            Connect PeopleFlow with the tools your team already uses. No more data silos or manual imports.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {integrations.map((integration, index) => (
            <Card key={index} className="border-2 hover:border-primary/50 transition-colors">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <integration.icon className="h-6 w-6 text-primary" />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground px-2 py-1 bg-muted rounded">
                    {integration.category}
                  </span>
                </div>
                <CardTitle className="text-xl mt-4">{integration.name}</CardTitle>
                <CardDescription>{integration.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-muted-foreground">
            Plus{' '}
            <span className="font-semibold text-foreground">50+ more integrations</span>{' '}
            via Zapier, Make, and our API
          </p>
        </div>
      </div>
    </section>
  );
}
