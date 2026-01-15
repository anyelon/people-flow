import { Target, Users, Zap, Heart } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Footer } from '../components/footer';

const values = [
  {
    icon: Target,
    title: 'Mission-Driven',
    description: 'We believe great teams are built on trust, transparency, and purpose.',
  },
  {
    icon: Users,
    title: 'People-First',
    description: 'Every feature we build starts with understanding real human needs.',
  },
  {
    icon: Zap,
    title: 'Innovation',
    description: 'We constantly push boundaries to simplify complex HR workflows.',
  },
  {
    icon: Heart,
    title: 'Empathy',
    description: 'We care deeply about the success and well-being of our customers.',
  },
];

const team = [
  {
    name: 'Sarah Chen',
    role: 'CEO & Co-founder',
    bio: 'Former VP of People Operations at a Fortune 500 company with 15 years of HR experience.',
  },
  {
    name: 'Michael Rodriguez',
    role: 'CTO & Co-founder',
    bio: 'Ex-Engineering Lead at major tech companies, passionate about building scalable systems.',
  },
  {
    name: 'Emily Thompson',
    role: 'Head of Product',
    bio: 'Product leader with a track record of launching successful B2B SaaS products.',
  },
];

/**
 * About Us page
 * Company mission, values, and team information
 */
export default function AboutPage() {
  return (
    <>
      <div className="min-h-screen bg-background">
        <section className="bg-muted/50 py-20">
          <div className="container max-w-4xl text-center">
            <h1 className="text-4xl font-bold tracking-tight mb-4">About PeopleFlow</h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              We're on a mission to make people management simple, intuitive, and human-centered for growing companies everywhere.
            </p>
          </div>
        </section>

        <section className="container max-w-4xl py-16">
          <div className="prose prose-gray dark:prose-invert max-w-none space-y-6">
            <h2 className="text-3xl font-bold">Our Story</h2>
            <p className="text-muted-foreground leading-relaxed">
              PeopleFlow was born from a simple observation: HR teams spend too much time on administrative tasks and not enough time on what matters—building great company culture and developing their people.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              After years of experiencing the frustrations of outdated HR systems firsthand, our founders decided to build something better. We started with a clear vision: create an intuitive, powerful platform that makes people management feel effortless.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              Today, we're proud to serve over 2,000 companies worldwide, from fast-growing startups to established enterprises. Our platform helps HR teams save 10+ hours per week on administrative work, giving them more time to focus on strategic initiatives and employee experience.
            </p>
          </div>
        </section>

        <section className="bg-muted/50 py-16">
          <div className="container max-w-6xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Our Values</h2>
              <p className="text-lg text-muted-foreground">
                The principles that guide everything we do
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              {values.map((value, index) => (
                <Card key={index} className="border-2">
                  <CardContent className="pt-6 text-center">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <value.icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg mb-2">{value.title}</h3>
                    <p className="text-sm text-muted-foreground">{value.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="container max-w-6xl py-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Meet Our Leadership</h2>
            <p className="text-lg text-muted-foreground">
              Experienced leaders passionate about reimagining HR
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {team.map((member, index) => (
              <Card key={index} className="border-2">
                <CardContent className="pt-6">
                  <div className="w-24 h-24 bg-muted rounded-full mx-auto mb-4" />
                  <div className="text-center">
                    <h3 className="font-semibold text-xl mb-1">{member.name}</h3>
                    <p className="text-primary text-sm mb-4">{member.role}</p>
                    <p className="text-sm text-muted-foreground">{member.bio}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="bg-muted/50 py-16">
          <div className="container max-w-4xl text-center">
            <h2 className="text-3xl font-bold mb-4">By the Numbers</h2>
            <div className="grid gap-8 md:grid-cols-3 mt-12">
              <div>
                <div className="text-4xl font-bold text-primary mb-2">2,000+</div>
                <p className="text-muted-foreground">Companies Trust Us</p>
              </div>
              <div>
                <div className="text-4xl font-bold text-primary mb-2">50,000+</div>
                <p className="text-muted-foreground">Active Users</p>
              </div>
              <div>
                <div className="text-4xl font-bold text-primary mb-2">99.9%</div>
                <p className="text-muted-foreground">Uptime SLA</p>
              </div>
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </>
  );
}
