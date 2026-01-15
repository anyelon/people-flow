import Link from 'next/link';
import { Search, MapPin, Briefcase, Clock } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Footer } from '../components/footer';

const featuredJobs = [
  {
    title: 'Senior Frontend Developer',
    company: 'TechCorp Inc.',
    location: 'San Francisco, CA',
    type: 'Full-time',
    postedAt: '2 days ago',
  },
  {
    title: 'Product Manager',
    company: 'Innovation Labs',
    location: 'New York, NY',
    type: 'Full-time',
    postedAt: '1 week ago',
  },
  {
    title: 'UX Designer',
    company: 'Design Studio',
    location: 'Remote',
    type: 'Contract',
    postedAt: '3 days ago',
  },
];

/**
 * Find a Job page
 * Job listings and search interface
 */
export default function FindJobPage() {
  return (
    <>
      <div className="min-h-screen bg-background">
        <section className="bg-muted/50 py-20">
          <div className="container">
            <div className="max-w-3xl mx-auto text-center mb-8">
              <h1 className="text-4xl font-bold tracking-tight mb-4">Find Your Next Opportunity</h1>
              <p className="text-lg text-muted-foreground">
                Discover amazing career opportunities from companies using PeopleFlow
              </p>
            </div>

            <div className="max-w-2xl mx-auto">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1">
                      <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Job title or keyword" className="pl-10" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="relative">
                        <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Location" className="pl-10" />
                      </div>
                    </div>
                    <Button>Search Jobs</Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="container py-16">
          <h2 className="text-2xl font-bold mb-8">Featured Opportunities</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredJobs.map((job, index) => (
              <Card key={index} className="hover:border-primary/50 transition-colors">
                <CardHeader>
                  <CardTitle className="text-xl">{job.title}</CardTitle>
                  <CardDescription>{job.company}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    <span>{job.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Briefcase className="h-4 w-4" />
                    <span>{job.type}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>Posted {job.postedAt}</span>
                  </div>
                  <Button className="w-full mt-4" variant="outline">
                    View Details
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-12 text-center">
            <p className="text-muted-foreground mb-4">Can't find what you're looking for?</p>
            <Button asChild>
              <Link href="/signup">Create a Job Alert</Link>
            </Button>
          </div>
        </section>
      </div>
      <Footer />
    </>
  );
}
