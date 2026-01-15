import Link from 'next/link';
import { ArrowRight, Play } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';

/**
 * Hero section component
 * Main landing page hero with headline, description, and CTAs
 */
export function Hero() {
  return (
    <section className="relative">
      <div className="container flex flex-col items-center gap-8 py-20 md:py-32">
        {/* Badge */}
        <Badge variant="secondary" className="px-4 py-1">
          <span className="text-sm font-medium">
            Trusted by 2,000+ teams worldwide
          </span>
        </Badge>

        {/* Headline */}
        <div className="flex flex-col items-center gap-4 text-center max-w-4xl">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
            Modern People Management for{' '}
            <span className="text-primary">Growing Teams</span>
          </h1>
          <p className="text-lg text-muted-foreground sm:text-xl md:text-2xl max-w-3xl">
            Streamline your HR processes, engage your employees, and build
            stronger teams with our intuitive people management platform.
          </p>
        </div>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <Button asChild size="lg" className="gap-2">
            <a href="http://localhost:3001/signup">
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </a>
          </Button>
          <Button asChild variant="outline" size="lg" className="gap-2">
            <Link href="#demo">
              <Play className="h-4 w-4" />
              Watch Demo
            </Link>
          </Button>
        </div>

        {/* Social Proof */}
        <p className="text-sm text-muted-foreground">
          No credit card required • Free 14-day trial • Cancel anytime
        </p>
      </div>

      {/* Background gradient */}
      <div className="absolute inset-x-0 top-0 -z-10 transform-gpu overflow-hidden blur-3xl">
        <div
          className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-primary to-secondary opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]"
          style={{
            clipPath:
              'polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)',
          }}
        />
      </div>
    </section>
  );
}
