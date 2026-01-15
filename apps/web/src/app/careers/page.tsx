import Link from 'next/link';
import { MapPin, Clock, Briefcase } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Footer } from '../components/footer';

const openings = [
  {
    title: 'Senior Frontend Engineer',
    department: 'Engineering',
    location: 'San Francisco, CA / Remote',
    type: 'Full-time',
    description: 'Build beautiful, performant user interfaces for our HR platform.',
  },
  {
    title: 'Product Designer',
    department: 'Design',
    location: 'Remote',
    type: 'Full-time',
    description: 'Design intuitive experiences that delight HR professionals and employees.',
  },
  {
    title: 'Customer Success Manager',
    department: 'Customer Success',
    location: 'New York, NY',
    type: 'Full-time',
    description: 'Help our customers achieve their HR goals and drive adoption.',
  },
  {
    title: 'Sales Development Representative',
    department: 'Sales',
    location: 'Remote',
    type: 'Full-time',
    description: 'Generate qualified leads and build relationships with potential customers.',
  },
];

const benefits = [
  'Competitive salary and equity',
  'Comprehensive health, dental, and vision insurance',
  'Unlimited PTO and flexible work schedule',
  '401(k) matching',
  'Professional development budget',
  'Remote work options',
  'Home office stipend',
  'Team retreats and events',
];

/**
 * Careers page
 * Job openings and company culture information
 */
export default function CareersPage() {
  return (
    <>
      <div className="min-h-screen bg-background">
        <section className="bg-muted/50 py-20">
          <div className="container max-w-4xl text-center">
            <h1 className="text-4xl font-bold tracking-tight mb-4">Join Our Team</h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              Help us build the future of people management. We're looking for talented, passionate individuals to join our growing team.
            </p>
          </div>
        </section>

        <section className="container max-w-6xl py-16">
          <div className="prose prose-gray dark:prose-invert max-w-none mb-12">
            <h2 className="text-3xl font-bold mb-4">Why Work at PeopleFlow?</h2>
            <p className="text-muted-foreground leading-relaxed">
              At PeopleFlow, we're building more than just software—we're creating a better way for companies to manage and support their people. Our team is passionate, collaborative, and committed to making a real impact on how organizations operate.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              We believe in work-life balance, continuous learning, and creating an inclusive environment where everyone can thrive. Join us and be part of a team that's reshaping the future of HR technology.
            </p>
          </div>

          <div className="mb-16">
            <h2 className="text-3xl font-bold mb-8">Benefits & Perks</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {benefits.map((benefit, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg
                      className="w-4 h-4 text-primary"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-muted-foreground">{benefit}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-3xl font-bold mb-8">Open Positions</h2>
            <div className="space-y-6">
              {openings.map((job, index) => (
                <Card key={index} className="border-2 hover:border-primary/50 transition-colors">
                  <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <CardTitle className="text-2xl">{job.title}</CardTitle>
                          <Badge variant="secondary">{job.department}</Badge>
                        </div>
                        <CardDescription className="text-base">{job.description}</CardDescription>
                      </div>
                      <Button asChild>
                        <Link href={`/careers/${index + 1}`}>Apply Now</Link>
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        <span>{job.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4" />
                        <span>{job.type}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>Posted 2 days ago</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="mt-12 text-center">
            <p className="text-muted-foreground mb-4">
              Don't see a position that fits? We're always looking for talented people.
            </p>
            <Button asChild variant="outline">
              <Link href="/contact">Send Us Your Resume</Link>
            </Button>
          </div>
        </section>

        <section className="bg-muted/50 py-16">
          <div className="container max-w-4xl text-center">
            <h2 className="text-3xl font-bold mb-4">Our Hiring Process</h2>
            <p className="text-muted-foreground mb-12">
              We've designed our process to be transparent and respectful of your time
            </p>
            <div className="grid gap-8 md:grid-cols-4 text-left">
              <div>
                <div className="text-2xl font-bold text-primary mb-2">1</div>
                <h3 className="font-semibold mb-2">Application</h3>
                <p className="text-sm text-muted-foreground">Submit your resume and tell us why you're interested</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-primary mb-2">2</div>
                <h3 className="font-semibold mb-2">Phone Screen</h3>
                <p className="text-sm text-muted-foreground">30-minute call to discuss your background and the role</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-primary mb-2">3</div>
                <h3 className="font-semibold mb-2">Team Interviews</h3>
                <p className="text-sm text-muted-foreground">Meet with team members and showcase your skills</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-primary mb-2">4</div>
                <h3 className="font-semibold mb-2">Offer</h3>
                <p className="text-sm text-muted-foreground">Receive an offer and join the team!</p>
              </div>
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </>
  );
}
