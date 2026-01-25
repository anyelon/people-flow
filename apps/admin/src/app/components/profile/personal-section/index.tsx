'use client';

import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Input,
  Button,
} from '@my-workspace/ui';
import { updateProfileAction } from '@/lib/server/profile-actions';
import type { UserProfile } from '@/lib/api-client';
import type { Gender, Address } from '@my-workspace/validation';
import { ProfilePersonalInfo } from '../profile-personal-info';
import { ProfileContactInfo } from '../profile-contact-info';

interface PersonalSectionProps {
  initialUser: UserProfile;
}

/**
 * Personal information section of user profile
 * Displays and allows editing of basic user details
 *
 * Uses Server Actions for updates and receives initial data from Server Component parent.
 */
export function PersonalSection({ initialUser }: PersonalSectionProps) {
  const [user, setUser] = useState<UserProfile>(initialUser);
  const [firstName, setFirstName] = useState(initialUser.firstName);
  const [lastName, setLastName] = useState(initialUser.lastName);
  const [gender, setGender] = useState<Gender | undefined>(initialUser.gender);
  const [genderDescription, setGenderDescription] = useState(
    initialUser.genderDescription || '',
  );
  const [dateOfBirth, setDateOfBirth] = useState(initialUser.dateOfBirth || '');
  const [phoneNumber, setPhoneNumber] = useState(initialUser.phoneNumber || '');
  const [address, setAddress] = useState<Address | undefined>(
    initialUser.address,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPersonalInfoValid, setIsPersonalInfoValid] = useState(true);
  const [isContactInfoValid, setIsContactInfoValid] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMessage(null);

    // Only send fields that have changed
    const updates: {
      firstName?: string;
      lastName?: string;
      gender?: Gender;
      genderDescription?: string;
      dateOfBirth?: string;
      phoneNumber?: string;
      address?: Address;
    } = {};

    if (firstName !== user.firstName) {
      updates.firstName = firstName;
    }
    if (lastName !== user.lastName) {
      updates.lastName = lastName;
    }
    if (gender !== user.gender) {
      updates.gender = gender;
    }
    if (genderDescription !== (user.genderDescription || '')) {
      updates.genderDescription = genderDescription;
    }
    if (dateOfBirth !== (user.dateOfBirth || '')) {
      updates.dateOfBirth = dateOfBirth;
    }
    if (phoneNumber !== (user.phoneNumber || '')) {
      updates.phoneNumber = phoneNumber;
    }
    if (JSON.stringify(address) !== JSON.stringify(user.address)) {
      updates.address = address;
    }

    // If nothing changed, don't make request
    if (Object.keys(updates).length === 0) {
      setSuccessMessage('No changes to save');
      setSaving(false);
      return;
    }

    const result = await updateProfileAction(updates);

    if (result.success && result.user) {
      setUser(result.user);
      setFirstName(result.user.firstName);
      setLastName(result.user.lastName);
      setGender(result.user.gender);
      setGenderDescription(result.user.genderDescription || '');
      setDateOfBirth(result.user.dateOfBirth || '');
      setPhoneNumber(result.user.phoneNumber || '');
      setAddress(result.user.address);
      setSuccessMessage('Profile updated successfully');
    } else {
      setError(result.error || 'Failed to update profile');
    }

    setSaving(false);
  };

  const handleCancel = () => {
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setGender(user.gender);
    setGenderDescription(user.genderDescription || '');
    setDateOfBirth(user.dateOfBirth || '');
    setPhoneNumber(user.phoneNumber || '');
    setAddress(user.address);
    setError(null);
    setSuccessMessage(null);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>
              Your personal details and contact information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                  required
                  minLength={1}
                  maxLength={50}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last name"
                  required
                  minLength={1}
                  maxLength={50}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={user.email}
                placeholder="Email address"
                disabled
                className="bg-muted"
              />
              <p className="text-sm text-muted-foreground">
                Email cannot be changed
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Input
                id="role"
                value={user.role}
                disabled
                className="bg-muted"
              />
              <p className="text-sm text-muted-foreground">
                Role is managed by administrators
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Account Status</Label>
              <Input
                id="status"
                value={user.status}
                disabled
                className="bg-muted"
              />
            </div>
          </CardContent>
        </Card>

        {/* Personal Information */}
        <ProfilePersonalInfo
          gender={gender}
          genderDescription={genderDescription}
          dateOfBirth={dateOfBirth}
          onGenderChange={setGender}
          onGenderDescriptionChange={setGenderDescription}
          onDateOfBirthChange={setDateOfBirth}
          onValidationChange={setIsPersonalInfoValid}
        />

        {/* Contact Information */}
        <ProfileContactInfo
          phoneNumber={phoneNumber}
          address={address}
          onPhoneNumberChange={setPhoneNumber}
          onAddressChange={(newAddress) =>
            setAddress(newAddress as Address | undefined)
          }
          onValidationChange={setIsContactInfoValid}
        />

        {/* Messages */}
        {error && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <p className="text-sm text-destructive">{error}</p>
            </CardContent>
          </Card>
        )}

        {successMessage && (
          <Card className="border-green-500">
            <CardContent className="pt-6">
              <p className="text-sm text-green-600">{successMessage}</p>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving || !isPersonalInfoValid || !isContactInfoValid}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>
    </form>
  );
}
