import Link from 'next/link';
import { Search, MapPin, Briefcase, GraduationCap, Award } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Footer } from '../components/footer';

const featuredCandidates = [
  {
    name: 'Sarah Johnson',
    title: 'Senior Product Designer',
    location: 'San Francisco, CA',
    experience: '8 years',
    skills: ['UI/UX', 'Figma', 'Design Systems'],
    availability: 'Available',
  },
  {
    name: 'Michael Chen',
    title: 'Full Stack Engineer',
    location: 'Seattle, WA',
    experience: '6 years',
    skills: ['React', 'Node.js', 'TypeScript'],
    availability: 'Available in 2 weeks',
  },
  {
    name: 'Emily Rodriguez',
    title: 'Data Scientist',
    location: 'Remote',
    experience: '5 years',
    skills: ['Python', 'Machine Learning', 'SQL'],
    availability: 'Available',
  },
];

/**
 * Find Talent page
 * Candidate listings and search interface for employers
 */
export default function FindTalentPage() {
  return (
    <>
      <div className="min-h-screen bg-background">
        <section className="bg-muted/50 py-20">
          <div className="container">
            <div className="max-w-3xl mx-auto text-center mb-8">
              <h1 className="text-4xl font-bold tracking-tight mb-4">Find Top Talent</h1>
              <p className="text-lg text-muted-foreground">
                Connect with qualified candidates actively seeking new opportunities
              </p>
            </div>

            <div className="max-w-2xl mx-auto">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1">
                      <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Skills or job title" className="pl-10" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="relative">
                        <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Location" className="pl-10" />
                      </div>
                    </div>
                    <Button>Search Candidates</Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="container py-16">
          <h2 className="text-2xl font-bold mb-8">Featured Candidates</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredCandidates.map((candidate, index) => (
              <Card key={index} className="hover:border-primary/50 transition-colors">
                <CardHeader>
                  <div className="flex items-center gap-4 mb-2">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback>
                        {candidate.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">{candidate.name}</CardTitle>
                      <CardDescription>{candidate.title}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    <span>{candidate.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Briefcase className="h-4 w-4" />
                    <span>{candidate.experience} experience</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Award className="h-4 w-4" />
                    <span>{candidate.availability}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-4">
                    {candidate.skills.map((skill, idx) => (
                      <Badge key={idx} variant="secondary">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                  <Button className="w-full mt-4" variant="outline">
                    View Profile
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-12 text-center">
            <p className="text-muted-foreground mb-4">Ready to post a job opening?</p>
            <Button asChild>
              <Link href="/signup">Get Started</Link>
            </Button>
          </div>
        </section>

        <section className="bg-muted/50 py-16">
          <div className="container max-w-4xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Why Companies Choose PeopleFlow</h2>
              <p className="text-lg text-muted-foreground">
                The best platform for finding and managing talent
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              <div className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <GraduationCap className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Qualified Candidates</h3>
                <p className="text-sm text-muted-foreground">
                  Access pre-vetted professionals with verified skills and experience
                </p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Smart Matching</h3>
                <p className="text-sm text-muted-foreground">
                  AI-powered recommendations to find the perfect fit for your team
                </p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Award className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Fast Hiring</h3>
                <p className="text-sm text-muted-foreground">
                  Streamlined process reduces time-to-hire by 40% on average
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </>
  );
}
