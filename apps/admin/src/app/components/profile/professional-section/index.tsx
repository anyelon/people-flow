import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Input,
  Button,
  Badge,
} from '@my-workspace/ui';
import { sampleUserProfessional } from '@/lib/sample-data';

/**
 * Professional information section of user profile
 * Displays employment details, skills, and certifications
 */
export function ProfessionalSection() {
  const user = sampleUserProfessional;

  return (
    <div className="space-y-6">
      {/* Employment Details */}
      <Card>
        <CardHeader>
          <CardTitle>Employment Details</CardTitle>
          <CardDescription>Your job and organizational information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="employeeId">Employee ID</Label>
              <Input
                id="employeeId"
                defaultValue={user.employeeId}
                disabled
                className="bg-muted"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                defaultValue={user.startDate}
                disabled
                className="bg-muted"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                defaultValue={user.department}
                placeholder="Department"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="position">Position</Label>
              <Input
                id="position"
                defaultValue={user.position}
                placeholder="Position"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="manager">Manager</Label>
              <Input
                id="manager"
                defaultValue={user.manager}
                placeholder="Manager name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="employmentType">Employment Type</Label>
              <Input
                id="employmentType"
                defaultValue={user.employmentType}
                placeholder="Employment type"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="workLocation">Work Location</Label>
            <Input
              id="workLocation"
              defaultValue={user.workLocation}
              placeholder="Work location"
            />
          </div>
        </CardContent>
      </Card>

      {/* Skills */}
      <Card>
        <CardHeader>
          <CardTitle>Skills</CardTitle>
          <CardDescription>Your technical and professional skills</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {user.skills.map((skill, index) => (
              <Badge key={index} variant="secondary">
                {skill}
              </Badge>
            ))}
          </div>
          <Button variant="outline" size="sm" className="mt-4">
            Add Skill
          </Button>
        </CardContent>
      </Card>

      {/* Certifications */}
      <Card>
        <CardHeader>
          <CardTitle>Certifications</CardTitle>
          <CardDescription>
            Your professional certifications and credentials
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {user.certifications.map((cert, index) => (
            <div
              key={index}
              className="p-4 border rounded-lg space-y-2"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold">{cert.name}</h4>
                  <p className="text-sm text-muted-foreground">{cert.issuer}</p>
                </div>
                <Badge variant="outline">
                  {cert.expiryDate ? 'Valid' : 'Lifetime'}
                </Badge>
              </div>
              <div className="text-sm text-muted-foreground">
                Issued: {new Date(cert.issueDate).toLocaleDateString()}
                {cert.expiryDate &&
                  ` • Expires: ${new Date(cert.expiryDate).toLocaleDateString()}`}
              </div>
            </div>
          ))}
          <Button variant="outline" size="sm">
            Add Certification
          </Button>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-end gap-4">
        <Button variant="outline">Cancel</Button>
        <Button>Save Changes</Button>
      </div>
    </div>
  );
}
