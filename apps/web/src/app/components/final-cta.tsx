import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '../../components/ui/button';

/**
 * Final CTA section component
 * Call-to-action before footer to convert visitors
 */
export function FinalCTA() {
  return (
    <section className="bg-primary text-primary-foreground">
      <div className="container py-20 md:py-32">
        <div className="flex flex-col items-center gap-8 text-center max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            Ready to Transform Your People Operations?
          </h2>
          <p className="text-lg text-primary-foreground/90">
            Join 2,000+ companies using PeopleFlow to build stronger, more engaged teams. Start your free 14-day trial today—no credit card required.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="gap-2 text-base px-8"
            >
              <Link href="/signup">
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="gap-2 text-base px-8 bg-transparent text-primary-foreground border-primary-foreground/30 hover:bg-primary-foreground/10"
            >
              <Link href="/contact">Talk to Sales</Link>
            </Button>
          </div>
          <div className="flex flex-col sm:flex-row gap-6 text-sm text-primary-foreground/80 mt-4">
            <div className="flex items-center gap-2">
              <svg
                className="h-5 w-5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M5 13l4 4L19 7" />
              </svg>
              <span>No credit card required</span>
            </div>
            <div className="flex items-center gap-2">
              <svg
                className="h-5 w-5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M5 13l4 4L19 7" />
              </svg>
              <span>14-day free trial</span>
            </div>
            <div className="flex items-center gap-2">
              <svg
                className="h-5 w-5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M5 13l4 4L19 7" />
              </svg>
              <span>Cancel anytime</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
