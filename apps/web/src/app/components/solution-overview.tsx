import { Check } from 'lucide-react';

const benefits = [
  'Centralized employee database',
  'Automated HR workflows',
  'Real-time analytics and insights',
  'Mobile-first employee experience',
  'Seamless integrations',
  'Enterprise-grade security',
];

/**
 * Solution Overview section component
 * Presents the platform as the solution to pain points
 */
export function SolutionOverview() {
  return (
    <section className="bg-muted/50">
      <div className="container py-20 md:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Content */}
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl mb-4">
                One Platform for All Your People Operations
              </h2>
              <p className="text-lg text-muted-foreground">
                PeopleFlow brings everything together in a single, intuitive platform. Automate workflows, engage employees, and make data-driven decisions with confidence.
              </p>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {benefits.map((benefit, index) => (
                <li key={index} className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-primary rounded-full flex items-center justify-center mt-0.5">
                    <Check className="h-4 w-4 text-primary-foreground" />
                  </div>
                  <span className="text-sm font-medium">{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Visual placeholder */}
          <div className="relative">
            <div className="aspect-square bg-gradient-to-br from-primary/20 to-secondary/20 rounded-2xl flex items-center justify-center">
              <div className="text-center p-8">
                <p className="text-muted-foreground text-sm">
                  [Platform Screenshot]
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Dashboard showing employee metrics and insights
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
