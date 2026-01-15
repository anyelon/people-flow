import { CheckCircle2, Download, Rocket, Settings } from 'lucide-react';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card';

const steps = [
  {
    step: '01',
    icon: Download,
    title: 'Import Your Data',
    description:
      'Upload your existing employee data via CSV or connect your current HR system. Our migration team helps ensure a smooth transition.',
  },
  {
    step: '02',
    icon: Settings,
    title: 'Configure Your Workflows',
    description:
      'Set up approval chains, notification preferences, and custom fields to match your company processes in minutes.',
  },
  {
    step: '03',
    icon: Rocket,
    title: 'Invite Your Team',
    description:
      'Send invitations to employees and managers. They get instant access to their personalized dashboard and self-service tools.',
  },
  {
    step: '04',
    icon: CheckCircle2,
    title: 'Start Managing Smarter',
    description:
      'Watch as manual tasks become automated, data becomes insights, and your team becomes more engaged. Support available 24/7.',
  },
];

/**
 * How It Works section component
 * Step-by-step guide on getting started with the platform
 */
export function HowItWorks() {
  return (
    <section className="bg-muted/50">
      <div className="container py-20 md:py-32">
        <div className="flex flex-col items-center gap-4 text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            Get Started in Minutes, Not Months
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl">
            Our guided setup process gets you up and running fast, with support every step of the way.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
          {/* Connection lines (hidden on mobile) */}
          <div className="hidden lg:block absolute top-20 left-0 right-0 h-0.5 bg-border" />

          {steps.map((item, index) => (
            <Card key={index} className="relative border-2">
              <CardHeader>
                <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center mb-4 relative z-10">
                  <item.icon className="h-6 w-6 text-primary-foreground" />
                </div>
                <div className="text-sm font-bold text-primary mb-2">
                  STEP {item.step}
                </div>
                <CardTitle className="text-xl">{item.title}</CardTitle>
                <CardDescription className="text-base">
                  {item.description}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-muted-foreground">
            Average setup time: <span className="font-semibold text-foreground">30 minutes</span>
          </p>
        </div>
      </div>
    </section>
  );
}
