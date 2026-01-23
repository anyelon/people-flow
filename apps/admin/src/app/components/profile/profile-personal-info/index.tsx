'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@my-workspace/ui';
import type { Gender } from '@my-workspace/validation';

interface ProfilePersonalInfoProps {
  gender?: Gender;
  genderDescription?: string;
  dateOfBirth?: string;
  onGenderChange: (gender: Gender | undefined) => void;
  onGenderDescriptionChange: (description: string) => void;
  onDateOfBirthChange: (dob: string) => void;
}

/**
 * Profile Personal Info Component
 *
 * Handles gender identity and date of birth fields.
 * Shows conditional genderDescription field when "prefer-to-describe" is selected.
 */
export function ProfilePersonalInfo({
  gender,
  genderDescription,
  dateOfBirth,
  onGenderChange,
  onGenderDescriptionChange,
  onDateOfBirthChange,
}: ProfilePersonalInfoProps) {
  const showGenderDescription = gender === 'prefer-to-describe';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Personal Information</CardTitle>
        <CardDescription>
          Your gender identity and date of birth
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="gender">Gender (Optional)</Label>
          <Select
            value={gender}
            onValueChange={(value) =>
              onGenderChange(value as Gender | undefined)
            }
          >
            <SelectTrigger id="gender">
              <SelectValue placeholder="Select gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="non-binary">Non-binary</SelectItem>
              <SelectItem value="prefer-not-to-say">
                Prefer not to say
              </SelectItem>
              <SelectItem value="prefer-to-describe">
                Prefer to describe
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {showGenderDescription && (
          <div className="space-y-2">
            <Label htmlFor="genderDescription">
              Gender Description (Required)
            </Label>
            <Input
              id="genderDescription"
              value={genderDescription || ''}
              onChange={(e) => onGenderDescriptionChange(e.target.value)}
              placeholder="Please describe your gender identity"
              maxLength={100}
              required={showGenderDescription}
            />
            <p className="text-sm text-muted-foreground">
              Maximum 100 characters
            </p>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="dateOfBirth">Date of Birth (Optional)</Label>
          <Input
            id="dateOfBirth"
            type="date"
            value={dateOfBirth || ''}
            onChange={(e) => onDateOfBirthChange(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
          />
          <p className="text-sm text-muted-foreground">
            Must be between 13 and 130 years old
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
