import Link from 'next/link';
import { Check } from 'lucide-react';
import { Button } from '../../components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';

const plans = [
  {
    name: 'Starter',
    description: 'Perfect for small teams getting started',
    price: '$49',
    period: 'per month',
    features: [
      'Up to 50 employees',
      'Employee database',
      'Time-off tracking',
      'Document storage (5GB)',
      'Email support',
      'Mobile app access',
    ],
    cta: 'Start Free Trial',
    href: '/signup?plan=starter',
    popular: false,
  },
  {
    name: 'Professional',
    description: 'For growing companies that need more',
    price: '$149',
    period: 'per month',
    features: [
      'Up to 200 employees',
      'Everything in Starter',
      'Performance management',
      'Custom workflows',
      'Advanced reporting',
      'Document storage (50GB)',
      'Integrations',
      'Priority support',
    ],
    cta: 'Start Free Trial',
    href: '/signup?plan=professional',
    popular: true,
  },
  {
    name: 'Enterprise',
    description: 'Advanced features for large organizations',
    price: 'Custom',
    period: 'contact sales',
    features: [
      'Unlimited employees',
      'Everything in Professional',
      'Advanced security (SSO, SAML)',
      'Unlimited document storage',
      'Custom integrations',
      'Dedicated account manager',
      'SLA guarantee',
      'On-premise deployment option',
    ],
    cta: 'Contact Sales',
    href: '/contact?plan=enterprise',
    popular: false,
  },
];

/**
 * Pricing section component
 * Displays pricing tiers with features and CTAs
 */
export function Pricing() {
  return (
    <section className="bg-background">
      <div className="container py-20 md:py-32">
        <div className="flex flex-col items-center gap-4 text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            Simple, Transparent Pricing
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl">
            Choose the plan that fits your team size and needs. All plans include a 14-day free trial.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <Card
              key={index}
              className={`relative border-2 ${
                plan.popular ? 'border-primary shadow-lg scale-105' : ''
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-0 right-0 flex justify-center">
                  <Badge className="px-3 py-1">Most Popular</Badge>
                </div>
              )}

              <CardHeader>
                <CardTitle className="text-2xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
                <div className="pt-4">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  {plan.price !== 'Custom' && (
                    <span className="text-muted-foreground ml-2">/ {plan.period}</span>
                  )}
                  {plan.price === 'Custom' && (
                    <span className="text-muted-foreground ml-2 block text-sm">
                      {plan.period}
                    </span>
                  )}
                </div>
              </CardHeader>

              <CardContent>
                <ul className="space-y-3">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter>
                <Button
                  asChild
                  className="w-full"
                  variant={plan.popular ? 'default' : 'outline'}
                  size="lg"
                >
                  <Link href={plan.href}>{plan.cta}</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        <div className="mt-12 text-center text-sm text-muted-foreground">
          <p>
            All plans include a 14-day free trial • No credit card required • Cancel anytime
          </p>
        </div>
      </div>
    </section>
  );
}
