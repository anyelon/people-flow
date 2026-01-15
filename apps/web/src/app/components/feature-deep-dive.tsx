import Link from 'next/link';
import { ArrowRight, Calendar, FileText, TrendingUp } from 'lucide-react';
import { Button } from '../../components/ui/button';

const deepDives = [
  {
    id: 'onboarding',
    icon: FileText,
    title: 'Streamlined Onboarding',
    subtitle: 'Get new hires productive from day one',
    description:
      'Create personalized onboarding journeys with automated task assignments, document collection, and welcome messages. New employees get a structured experience while HR saves hours of manual work.',
    benefits: [
      'Pre-boarding task automation',
      'Digital document signing',
      'Custom onboarding checklists',
      'Progress tracking dashboards',
      'Integration with IT provisioning',
    ],
    stats: {
      metric: '70%',
      label: 'Faster onboarding',
    },
  },
  {
    id: 'time-off',
    icon: Calendar,
    title: 'Intelligent Time-Off Management',
    subtitle: 'Balance employee needs with business requirements',
    description:
      'Automated PTO tracking with customizable policies, approval workflows, and team calendars. Employees can see their balances and request time off with one click, while managers get full visibility into coverage.',
    benefits: [
      'Automated accrual calculations',
      'Multi-level approval workflows',
      'Team availability calendar',
      'Mobile time-off requests',
      'Integration with payroll',
    ],
    stats: {
      metric: '90%',
      label: 'Reduced approval time',
    },
  },
  {
    id: 'performance',
    icon: TrendingUp,
    title: 'Continuous Performance Management',
    subtitle: 'Build a culture of feedback and growth',
    description:
      'Move beyond annual reviews with continuous feedback, goal tracking, and 360-degree assessments. Help employees grow while gaining insights into team performance and development needs.',
    benefits: [
      'Goal setting and OKR tracking',
      '360-degree feedback',
      'One-on-one meeting templates',
      'Performance review cycles',
      'Skills gap analysis',
    ],
    stats: {
      metric: '85%',
      label: 'Employee engagement',
    },
  },
];

/**
 * Feature Deep Dive sections component
 * Detailed exploration of key features with benefits and stats
 */
export function FeatureDeepDives() {
  return (
    <>
      {deepDives.map((feature, index) => (
        <section
          key={feature.id}
          className={index % 2 === 0 ? 'bg-background' : 'bg-muted/50'}
        >
          <div className="container py-20 md:py-32">
            <div
              className={`grid grid-cols-1 lg:grid-cols-2 gap-12 items-center ${
                index % 2 === 1 ? 'lg:flex-row-reverse' : ''
              }`}
            >
              {/* Content */}
              <div
                className={`flex flex-col gap-6 ${
                  index % 2 === 1 ? 'lg:order-2' : ''
                }`}
              >
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>

                <div>
                  <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl mb-2">
                    {feature.title}
                  </h2>
                  <p className="text-xl text-muted-foreground">
                    {feature.subtitle}
                  </p>
                </div>

                <p className="text-lg text-muted-foreground">
                  {feature.description}
                </p>

                <ul className="space-y-3">
                  {feature.benefits.map((benefit, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 bg-primary rounded-full flex items-center justify-center mt-0.5">
                        <ArrowRight className="h-4 w-4 text-primary-foreground" />
                      </div>
                      <span className="text-sm font-medium">{benefit}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center gap-8 pt-4">
                  <div>
                    <p className="text-4xl font-bold text-primary">
                      {feature.stats.metric}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {feature.stats.label}
                    </p>
                  </div>
                  <Button asChild variant="outline">
                    <Link href={`#${feature.id}`}>
                      Learn More
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Visual placeholder */}
              <div
                className={`relative ${index % 2 === 1 ? 'lg:order-1' : ''}`}
              >
                <div className="aspect-square bg-gradient-to-br from-primary/20 to-secondary/20 rounded-2xl flex items-center justify-center">
                  <div className="text-center p-8">
                    <p className="text-muted-foreground text-sm">
                      [{feature.title} Feature Screenshot]
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Interactive demo of {feature.title.toLowerCase()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
