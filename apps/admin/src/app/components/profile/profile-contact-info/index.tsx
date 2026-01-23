'use client';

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

interface ProfileContactInfoProps {
  phoneNumber?: string;
  address?: Address;
  onPhoneNumberChange: (phone: string) => void;
  onAddressChange: (address: Partial<Address>) => void;
}

/**
 * Profile Contact Info Component
 *
 * Handles phone number and address fields.
 * Address follows "all or nothing" constraint - all fields required if address is provided.
 */
export function ProfileContactInfo({
  phoneNumber,
  address,
  onPhoneNumberChange,
  onAddressChange,
}: ProfileContactInfoProps) {
  const handleAddressFieldChange = (field: keyof Address, value: string) => {
    onAddressChange({
      ...address,
      [field]: value,
    });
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
            onChange={(e) => onPhoneNumberChange(e.target.value)}
            placeholder="+14155552671"
          />
          <p className="text-sm text-muted-foreground">
            E.164 format (e.g., +14155552671)
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <Label>Address (Optional)</Label>
            <p className="text-sm text-muted-foreground">
              All address fields are required if you provide an address
            </p>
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
              placeholder="US"
              maxLength={2}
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
              placeholder="123 Main St"
              maxLength={200}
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
                placeholder="San Francisco"
                maxLength={100}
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
                placeholder="CA"
                maxLength={100}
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
              placeholder="94102"
              maxLength={20}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
