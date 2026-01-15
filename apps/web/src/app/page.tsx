import { Hero } from './components/hero';
import { SocialProof } from './components/social-proof';
import { PainPoints } from './components/pain-points';
import { SolutionOverview } from './components/solution-overview';
import { Features } from './components/features';
import { FeatureDeepDives } from './components/feature-deep-dive';
import { HowItWorks } from './components/how-it-works';
import { Testimonials } from './components/testimonials';
import { Integrations } from './components/integrations';
import { Pricing } from './components/pricing';
import { FAQ } from './components/faq';
import { FinalCTA } from './components/final-cta';
import { Footer } from './components/footer';

/**
 * Landing page
 * Complete People Management SaaS landing page with all 15 sections
 */
export default function LandingPage() {
  return (
    <>
      <Hero />
      <SocialProof />
      <PainPoints />
      <SolutionOverview />
      <Features />
      <FeatureDeepDives />
      <HowItWorks />
      <Testimonials />
      <Integrations />
      <Pricing />
      <FAQ />
      <FinalCTA />
      <Footer />
    </>
  );
}
