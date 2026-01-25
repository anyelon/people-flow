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
} from '@my-workspace/ui';
import type { Address } from '@my-workspace/validation';
import {
  validatePhoneNumber,
  validateAddress,
} from '@/lib/profile-field-validator';

interface ProfileContactInfoProps {
  phoneNumber?: string;
  address?: Address;
  onPhoneNumberChange: (phone: string) => void;
  onAddressChange: (address: Partial<Address>) => void;
  onValidationChange?: (isValid: boolean) => void;
}

/**
 * Profile Contact Info Component
 *
 * Handles phone number and address fields with real-time validation.
 * Address follows "all or nothing" constraint - all fields required if address is provided.
 * Validates on blur and provides immediate feedback with error messages.
 */
export function ProfileContactInfo({
  phoneNumber,
  address,
  onPhoneNumberChange,
  onAddressChange,
  onValidationChange,
}: ProfileContactInfoProps) {
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [addressError, setAddressError] = useState<string | undefined>();

  // Notify parent of validation state changes
  useEffect(() => {
    const hasErrors = phoneError !== undefined || addressError !== undefined;
    onValidationChange?.(!hasErrors);
  }, [phoneError, addressError, onValidationChange]);

  const handlePhoneBlur = () => {
    // Only validate if field has content (field is optional)
    if (phoneNumber && phoneNumber.trim()) {
      const result = validatePhoneNumber(phoneNumber);
      setPhoneError(result.isValid ? undefined : result.error);
    } else {
      setPhoneError(undefined);
    }
  };

  const handlePhoneChange = (value: string) => {
    onPhoneNumberChange(value);
    // Clear error on change to give immediate feedback
    if (phoneError && value) {
      const result = validatePhoneNumber(value);
      setPhoneError(result.isValid ? undefined : result.error);
    } else if (!value) {
      setPhoneError(undefined);
    }
  };

  const handleAddressBlur = () => {
    const result = validateAddress(address || {});
    setAddressError(result.isValid ? undefined : result.error);
  };

  const handleAddressFieldChange = (field: keyof Address, value: string) => {
    const newAddress = {
      ...address,
      [field]: value,
    };
    onAddressChange(newAddress);

    // Re-validate on change if there was an error
    if (addressError) {
      const result = validateAddress(newAddress);
      setAddressError(result.isValid ? undefined : result.error);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contact Information</CardTitle>
        <CardDescription>Your phone number and mailing address</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="phoneNumber">Phone Number (Optional)</Label>
          <Input
            id="phoneNumber"
            type="tel"
            value={phoneNumber || ''}
            onChange={(e) => handlePhoneChange(e.target.value)}
            onBlur={handlePhoneBlur}
            placeholder="+14155552671"
            className={phoneError ? 'border-destructive' : undefined}
            aria-invalid={phoneError ? 'true' : 'false'}
            aria-describedby={
              phoneError ? 'phoneNumber-error' : 'phoneNumber-hint'
            }
          />
          {phoneError ? (
            <p id="phoneNumber-error" className="text-sm text-destructive">
              {phoneError}
            </p>
          ) : (
            <p id="phoneNumber-hint" className="text-sm text-muted-foreground">
              E.164 format (e.g., +14155552671)
            </p>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <Label>Address (Optional)</Label>
            <p className="text-sm text-muted-foreground">
              All address fields are required if you provide an address
            </p>
            {addressError && (
              <p className="text-sm text-destructive mt-2">{addressError}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="country">Country</Label>
            <Input
              id="country"
              value={address?.country || ''}
              onChange={(e) =>
                handleAddressFieldChange(
                  'country',
                  e.target.value.toUpperCase(),
                )
              }
              onBlur={handleAddressBlur}
              placeholder="US"
              maxLength={2}
              className={addressError ? 'border-destructive' : undefined}
            />
            <p className="text-sm text-muted-foreground">
              ISO 3166-1 alpha-2 code (e.g., US, GB, CA)
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="street">Street Address</Label>
            <Input
              id="street"
              value={address?.street || ''}
              onChange={(e) =>
                handleAddressFieldChange('street', e.target.value)
              }
              onBlur={handleAddressBlur}
              placeholder="123 Main St"
              maxLength={200}
              className={addressError ? 'border-destructive' : undefined}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="street2">Apartment, Suite, etc. (Optional)</Label>
            <Input
              id="street2"
              value={address?.street2 || ''}
              onChange={(e) =>
                handleAddressFieldChange('street2', e.target.value)
              }
              onBlur={handleAddressBlur}
              placeholder="Apt 4B"
              maxLength={200}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={address?.city || ''}
                onChange={(e) =>
                  handleAddressFieldChange('city', e.target.value)
                }
                onBlur={handleAddressBlur}
                placeholder="San Francisco"
                maxLength={100}
                className={addressError ? 'border-destructive' : undefined}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="state">State/Province/Region</Label>
              <Input
                id="state"
                value={address?.state || ''}
                onChange={(e) =>
                  handleAddressFieldChange('state', e.target.value)
                }
                onBlur={handleAddressBlur}
                placeholder="CA"
                maxLength={100}
                className={addressError ? 'border-destructive' : undefined}
              />
              <p className="text-sm text-muted-foreground">
                Required for US, CA, AU, IN
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="postalCode">Postal/ZIP Code</Label>
            <Input
              id="postalCode"
              value={address?.postalCode || ''}
              onChange={(e) =>
                handleAddressFieldChange('postalCode', e.target.value)
              }
              onBlur={handleAddressBlur}
              placeholder="94102"
              maxLength={20}
              className={addressError ? 'border-destructive' : undefined}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
