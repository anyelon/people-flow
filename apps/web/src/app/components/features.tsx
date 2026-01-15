import { BarChart3, Users, Zap } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card';

const features = [
  {
    icon: Users,
    title: 'Employee Management',
    description:
      'Complete employee profiles with documents, certifications, time-off balances, and performance history all in one place.',
    highlights: [
      'Digital employee records',
      'Custom fields and tags',
      'Org chart visualization',
      'Document management',
    ],
  },
  {
    icon: Zap,
    title: 'Workflow Automation',
    description:
      'Automate repetitive HR tasks like onboarding, approvals, and reminders to save time and reduce errors.',
    highlights: [
      'Custom approval workflows',
      'Automated onboarding',
      'Email and Slack notifications',
      'Task assignment and tracking',
    ],
  },
  {
    icon: BarChart3,
    title: 'Analytics & Insights',
    description:
      'Make data-driven decisions with powerful analytics on turnover, engagement, performance, and more.',
    highlights: [
      'Real-time dashboards',
      'Custom reports',
      'Trend analysis',
      'Export to CSV/Excel',
    ],
  },
];

/**
 * Features section component
 * Displays key platform features with icons and descriptions
 */
export function Features() {
  return (
    <section className="bg-background">
      <div className="container py-20 md:py-32">
        <div className="flex flex-col items-center gap-4 text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            Everything You Need to Manage Your Team
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl">
            Powerful features designed to streamline every aspect of people management.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card key={index} className="border-2 hover:border-primary/50 transition-colors">
              <CardHeader>
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-2xl">{feature.title}</CardTitle>
                <CardDescription className="text-base">
                  {feature.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {feature.highlights.map((highlight, idx) => (
                    <li
                      key={idx}
                      className="text-sm text-muted-foreground flex items-center gap-2"
                    >
                      <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                      {highlight}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
