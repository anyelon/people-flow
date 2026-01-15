import { AlertCircle, Clock, FileSpreadsheet, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';

const painPoints = [
  {
    icon: FileSpreadsheet,
    title: 'Scattered Information',
    description:
      'Employee data spread across spreadsheets, emails, and filing cabinets makes it impossible to get a clear picture of your workforce.',
  },
  {
    icon: Clock,
    title: 'Manual Processes',
    description:
      'Hours wasted on repetitive HR tasks like onboarding, time-off tracking, and performance reviews that could be automated.',
  },
  {
    icon: AlertCircle,
    title: 'Compliance Risks',
    description:
      'Difficulty staying compliant with labor laws and regulations when records are disorganized and policies are outdated.',
  },
  {
    icon: Users,
    title: 'Poor Employee Experience',
    description:
      'Employees frustrated by slow responses, unclear processes, and lack of self-service options for basic HR needs.',
  },
];

/**
 * Pain Points section component
 * Highlights common problems that the platform solves
 */
export function PainPoints() {
  return (
    <section className="bg-background">
      <div className="container py-20 md:py-32">
        <div className="flex flex-col items-center gap-4 text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            HR Challenges Holding Your Team Back
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl">
            Managing people shouldn't be this hard. Here's what teams struggle with before PeopleFlow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {painPoints.map((point, index) => (
            <Card key={index} className="border-2">
              <CardHeader>
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-destructive/10 rounded-lg">
                    <point.icon className="h-6 w-6 text-destructive" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-xl">{point.title}</CardTitle>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{point.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
