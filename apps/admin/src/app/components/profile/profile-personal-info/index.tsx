'use client';

import { useState, useEffect } from 'react';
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
import {
  validateDateOfBirth,
  validateGenderDescription,
} from '@/lib/profile-field-validator';

interface ProfilePersonalInfoProps {
  gender?: Gender;
  genderDescription?: string;
  dateOfBirth?: string;
  onGenderChange: (gender: Gender | undefined) => void;
  onGenderDescriptionChange: (description: string) => void;
  onDateOfBirthChange: (dob: string) => void;
  onValidationChange?: (isValid: boolean) => void;
}

/**
 * Profile Personal Info Component
 *
 * Handles gender identity and date of birth fields with real-time validation.
 * Shows conditional genderDescription field when "prefer-to-describe" is selected.
 * Validates on blur and provides immediate feedback with error messages.
 */
export function ProfilePersonalInfo({
  gender,
  genderDescription,
  dateOfBirth,
  onGenderChange,
  onGenderDescriptionChange,
  onDateOfBirthChange,
  onValidationChange,
}: ProfilePersonalInfoProps) {
  const showGenderDescription = gender === 'prefer-to-describe';
  const [genderDescriptionError, setGenderDescriptionError] = useState<
    string | undefined
  >();
  const [dateOfBirthError, setDateOfBirthError] = useState<
    string | undefined
  >();

  // Notify parent of validation state changes
  useEffect(() => {
    const hasErrors =
      genderDescriptionError !== undefined || dateOfBirthError !== undefined;
    onValidationChange?.(!hasErrors);
  }, [genderDescriptionError, dateOfBirthError, onValidationChange]);

  const handleGenderChange = (value: string) => {
    const newGender = value as Gender | undefined;
    onGenderChange(newGender);
    // Clear gender description error when gender changes
    setGenderDescriptionError(undefined);
  };

  const handleGenderDescriptionBlur = () => {
    const result = validateGenderDescription(genderDescription || '', gender);
    setGenderDescriptionError(result.isValid ? undefined : result.error);
  };

  const handleGenderDescriptionChange = (value: string) => {
    onGenderDescriptionChange(value);
    // Clear error on change to give immediate feedback
    if (genderDescriptionError) {
      const result = validateGenderDescription(value, gender);
      setGenderDescriptionError(result.isValid ? undefined : result.error);
    }
  };

  const handleDateOfBirthBlur = () => {
    // Only validate if field has content
    if (dateOfBirth && dateOfBirth.trim()) {
      const result = validateDateOfBirth(dateOfBirth);
      setDateOfBirthError(result.isValid ? undefined : result.error);
    } else {
      // Clear error if field is empty (field is optional)
      setDateOfBirthError(undefined);
    }
  };

  const handleDateOfBirthChange = (value: string) => {
    onDateOfBirthChange(value);
    // Clear error on change to give immediate feedback
    if (dateOfBirthError) {
      if (value && value.trim()) {
        const result = validateDateOfBirth(value);
        setDateOfBirthError(result.isValid ? undefined : result.error);
      } else {
        setDateOfBirthError(undefined);
      }
    }
  };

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
          <Select value={gender} onValueChange={handleGenderChange}>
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
              onChange={(e) => handleGenderDescriptionChange(e.target.value)}
              onBlur={handleGenderDescriptionBlur}
              placeholder="Please describe your gender identity"
              maxLength={100}
              required={showGenderDescription}
              className={
                genderDescriptionError ? 'border-destructive' : undefined
              }
              aria-invalid={genderDescriptionError ? 'true' : 'false'}
              aria-describedby={
                genderDescriptionError
                  ? 'genderDescription-error'
                  : 'genderDescription-hint'
              }
            />
            {genderDescriptionError ? (
              <p
                id="genderDescription-error"
                className="text-sm text-destructive"
              >
                {genderDescriptionError}
              </p>
            ) : (
              <p
                id="genderDescription-hint"
                className="text-sm text-muted-foreground"
              >
                Maximum 100 characters
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="dateOfBirth">Date of Birth (Optional)</Label>
          <Input
            id="dateOfBirth"
            type="date"
            value={dateOfBirth || ''}
            onChange={(e) => handleDateOfBirthChange(e.target.value)}
            onBlur={handleDateOfBirthBlur}
            max={new Date().toISOString().split('T')[0]}
            className={dateOfBirthError ? 'border-destructive' : undefined}
            aria-invalid={dateOfBirthError ? 'true' : 'false'}
            aria-describedby={
              dateOfBirthError ? 'dateOfBirth-error' : 'dateOfBirth-hint'
            }
          />
          {dateOfBirthError ? (
            <p id="dateOfBirth-error" className="text-sm text-destructive">
              {dateOfBirthError}
            </p>
          ) : (
            <p id="dateOfBirth-hint" className="text-sm text-muted-foreground">
              Must be between 13 and 130 years old
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
