# Phase 1 Data Model: User Profile Extensions

**Date**: 2026-01-22 | **Branch**: `002-profile-gender-dob`

## Domain Entities

### User Profile (Extended)

**Existing Fields**:

- `id`: string (MongoDB ObjectId)
- `email`: string (normalized, lowercase, unique)
- `firstName`: string (1-50 chars, alphabetic + spaces/hyphens/apostrophes)
- `lastName`: string (1-50 chars, alphabetic + spaces/hyphens/apostrophes)
- `createdAt`: ISO 8601 datetime
- `updatedAt`: ISO 8601 datetime

**New Optional Fields**:

```typescript
interface UserProfile {
  // ... existing fields

  // Gender (optional, inclusive options)
  gender?: 'male' | 'female' | 'non-binary' | 'prefer-not-to-say' | 'prefer-to-describe';
  genderDescription?: string; // Max 100 chars, only if gender='prefer-to-describe'

  // Date of Birth (optional, ISO 8601 date only)
  dateOfBirth?: string; // ISO 8601: YYYY-MM-DD (e.g., "1995-03-15")

  // Phone Number (optional, E.164 format)
  phoneNumber?: string; // E.164: +[country code][national number] (e.g., "+14155552671")

  // Address (optional, but if provided all required fields must be present)
  address?: {
    // Required fields (must all be present if address is provided)
    country: string; // ISO 3166-1 alpha-2 code (e.g., "US", "SG", "JP")
    street: string; // Street address (max 255 chars, Unicode)
    city?: string; // City/locality (max 100 chars, optional for city-states like Singapore)
    postalCode?: string; // Postal/ZIP code (max 20 chars, format varies by country)

    // Conditionally required (required for countries with state divisions)
    state?: string; // State/Province/Region (max 100 chars, optional for most countries)

    // Additional optional fields for edge cases
    street2?: string; // Apartment/Suite/Unit number (max 100 chars)
    district?: string; // District/County (max 100 chars, for countries that use)
    neighborhood?: string; // Neighborhood/Bairro (max 100 chars, for countries that use, Brazil requires)

    // Metadata (internal tracking)
    _addressType?: 'residential' | 'commercial' | 'po-box' | 'military';
    _normalizedForm?: string; // For case-insensitive matching
    _updated?: string; // ISO 8601 timestamp of last address update
  } | null;
}
```

---

## Validation Rules

### Gender

- **Type**: Optional enum
- **Valid Values**: 'male', 'female', 'non-binary', 'prefer-not-to-say', 'prefer-to-describe'
- **Constraints**:
  - If gender = 'prefer-to-describe', then `genderDescription` must be provided (1-100 chars)
  - If gender ≠ 'prefer-to-describe', then `genderDescription` must be null/undefined

### Date of Birth

- **Type**: Optional string (ISO 8601 date format)
- **Format**: YYYY-MM-DD (e.g., "1995-03-15")
- **Storage**: No timezone information (date-only value)
- **Constraints**:
  - Cannot be in future: `dateOfBirth <= today`
  - Minimum age: >= 13 years old
  - Maximum age: <= 130 years old
  - Leap years: February 29 dates valid for leap years; age calculation handles non-leap years

### Phone Number

- **Type**: Optional string (E.164 format)
- **Format**: +[country code][national number] (max 15 digits, e.g., "+14155552671")
- **Storage**: Single string field, normalized to E.164 format
- **Constraints**:
  - Must match E.164 regex: `^\+[1-9]\d{1,14}$`
  - Must be valid per selected country using libphonenumber-js validation
  - Supports all international countries and formats
  - Accepts variable digit counts per country (4-15 digits for national number)

### Address

- **Type**: Optional nested object (but if any field provided, certain fields required)
- **Constraint**: "All or Nothing"
  - If address is null/undefined: No validation required
  - If address is provided: `country`, `street`, and `postalCode` MUST be present
  - `city` required for all countries EXCEPT city-states (SG, HK, MO, BH, QA, LU, MT, CY, IS)
  - `state` required for countries with state divisions (US, CA, AU, etc.)

**Field Validation**:

| Field        | Required If Address Provided        | Type   | Max Length | Format                       |
| ------------ | ----------------------------------- | ------ | ---------- | ---------------------------- |
| country      | Yes                                 | String | 2          | ISO 3166-1 alpha-2           |
| street       | Yes                                 | String | 255        | Unicode, no zero-width chars |
| city         | Conditional (not for city-states)   | String | 100        | Unicode                      |
| postalCode   | Conditional (varies by country)     | String | 20         | Regex varies by country      |
| state        | Conditional (countries with states) | String | 100        | Per country rules            |
| street2      | No                                  | String | 100        | Unicode                      |
| district     | No                                  | String | 100        | Unicode                      |
| neighborhood | Conditional (Brazil requires)       | String | 100        | Unicode                      |

**Country-Specific Rules**:

```typescript
const countryAddressRules = {
  US: { requireCity: true, requireState: true, requirePostal: true, postalPattern: /^\d{5}(-\d{4})?$/ },
  CA: { requireCity: true, requireState: true, requirePostal: true, postalPattern: /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i },
  GB: { requireCity: true, requireState: false, requirePostal: true, postalPattern: /^[A-Z]{1,2}\d{1,2}[A-Z\d]?\s?\d[A-Z]{2}$/i },
  SG: { requireCity: false, requireState: false, requirePostal: true, postalPattern: /^\d{6}$/ },
  JP: { requireCity: true, requireState: false, requirePostal: true, postalPattern: /^\d{3}-\d{4}$/ },
  CN: { requireCity: true, requireState: true, requirePostal: false, postalPattern: null },
  BR: { requireCity: true, requireState: true, requirePostal: true, requireNeighborhood: true },
  // ... additional countries
};
```

**Unicode Support**:

- All string fields accept Unicode characters (Chinese, Arabic, Cyrillic, Greek, Devanagari, Thai, Korean)
- Stored as UTF-8 in MongoDB (native support)
- Normalized to Unicode NFC form before storage and comparison
- Reject zero-width and control characters (security)

---

## MongoDB Schema

### User Collection

```javascript
{
  _id: ObjectId,
  email: String,              // unique index
  firstName: String,
  lastName: String,

  // New fields (all optional at document level)
  gender: {
    bsonType: ['string', 'null'],
    enum: ['male', 'female', 'non-binary', 'prefer-not-to-say', 'prefer-to-describe', null]
  },
  genderDescription: {
    bsonType: ['string', 'null'],
    maxLength: 100
  },

  dateOfBirth: {
    bsonType: ['string', 'null'],
    pattern: '^\d{4}-\d{2}-\d{2}$'  // YYYY-MM-DD
  },

  phoneNumber: {
    bsonType: ['string', 'null'],
    pattern: '^\+[1-9]\d{1,14}$'  // E.164 format
  },

  address: {
    bsonType: ['object', 'null'],
    properties: {
      country: { bsonType: 'string', maxLength: 2 },
      street: { bsonType: 'string', maxLength: 255 },
      city: { bsonType: ['string', 'null'], maxLength: 100 },
      state: { bsonType: ['string', 'null'], maxLength: 100 },
      postalCode: { bsonType: ['string', 'null'], maxLength: 20 },
      street2: { bsonType: ['string', 'null'], maxLength: 100 },
      district: { bsonType: ['string', 'null'], maxLength: 100 },
      neighborhood: { bsonType: ['string', 'null'], maxLength: 100 },
      _addressType: { bsonType: ['string', 'null'] },
      _normalizedForm: { bsonType: ['string', 'null'] },
      _updated: { bsonType: ['string', 'null'] }
    }
  },

  createdAt: ISODate,
  updatedAt: ISODate
}
```

### Indexes

```javascript
// Existing indexes (maintain)
db.users.createIndex({ email: 1 }, { unique: true });

// New indexes (for future queries if needed)
db.users.createIndex({ dateOfBirth: 1 });
db.users.createIndex({ 'address.country': 1 });
db.users.createIndex({ 'address.city': 1, 'address.country': 1 });
```

---

## API Request/Response Types

### Update Profile Request (PATCH /api/users/me)

```typescript
interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  gender?: 'male' | 'female' | 'non-binary' | 'prefer-not-to-say' | 'prefer-to-describe' | null;
  genderDescription?: string | null;
  dateOfBirth?: string | null; // ISO 8601 date: YYYY-MM-DD
  phoneNumber?: string | null; // E.164 format: +14155552671
  address?: {
    country: string; // ISO 3166-1 alpha-2
    street: string;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    street2?: string | null;
  } | null;
}
```

### User Profile Response (GET /api/users/me)

```typescript
interface UserProfileResponse {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  gender?: 'male' | 'female' | 'non-binary' | 'prefer-not-to-say' | 'prefer-to-describe' | null;
  genderDescription?: string | null;
  dateOfBirth?: string | null; // ISO 8601 date
  phoneNumber?: string | null; // E.164 format
  address?: {
    country: string;
    street: string;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    street2?: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
}
```

### Error Response (Validation Failure)

```typescript
interface ValidationErrorResponse {
  success: false;
  error: {
    code: string; // e.g., "VALIDATION_ERROR"
    message: string;
    errors: {
      field: string;
      message: string;
    }[];
  };
}
```

**Example Errors**:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Profile validation failed",
    "errors": [
      {
        "field": "dateOfBirth",
        "message": "Date of birth cannot be in the future"
      },
      {
        "field": "phoneNumber",
        "message": "Invalid phone number for the selected country"
      },
      {
        "field": "address.city",
        "message": "City is required for this country"
      }
    ]
  }
}
```

---

## Shared Validation Schemas (libs/validation)

All validation schemas go in `libs/validation/src/lib/schemas/`:

### gender.schemas.ts

```typescript
import { z } from 'zod';

export const genderSchema = z.enum(['male', 'female', 'non-binary', 'prefer-not-to-say', 'prefer-to-describe']).optional();

export const genderWithDescriptionSchema = z
  .object({
    gender: genderSchema,
    genderDescription: z.string().max(100).optional(),
  })
  .refine(
    (data) => {
      if (data.gender === 'prefer-to-describe') {
        return data.genderDescription && data.genderDescription.length > 0;
      }
      return true;
    },
    { path: ['genderDescription'], message: 'Description required when preferring to self-describe' },
  );

export type Gender = z.infer<typeof genderSchema>;
```

### dob.schemas.ts

```typescript
import { z } from 'zod';
import { differenceInYears } from 'date-fns';

export const dateOfBirthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)')
  .pipe(z.coerce.date())
  .refine((date) => date <= new Date(), 'Date of birth cannot be in the future')
  .refine((date) => differenceInYears(new Date(), date) >= 13, 'Must be at least 13 years old')
  .refine((date) => differenceInYears(new Date(), date) <= 130, 'Please enter a valid date of birth')
  .optional();

export type DateOfBirth = z.infer<typeof dateOfBirthSchema>;
```

### phone.schemas.ts

```typescript
import { z } from 'zod';
import { isValidPhoneNumber } from 'libphonenumber-js';

export const e164PhoneSchema = z
  .string()
  .regex(/^\+[1-9]\d{1,14}$/, 'Invalid phone number format')
  .refine((value) => isValidPhoneNumber(value), 'Invalid phone number for the selected country')
  .optional();

export type PhoneNumber = z.infer<typeof e164PhoneSchema>;
```

### address.schemas.ts

```typescript
import { z } from 'zod';

export const baseAddressSchema = z.object({
  country: z.string().length(2),
  street: z.string().min(1).max(255),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  postalCode: z.string().max(20).optional(),
  street2: z.string().max(100).optional(),
  district: z.string().max(100).optional(),
  neighborhood: z.string().max(100).optional(),
});

// Country-specific validation
export function createCountrySpecificAddressSchema(countryCode: string) {
  let schema = baseAddressSchema;

  // Cities not required for city-states
  const citiesNotRequired = ['SG', 'HK', 'MO', 'BH', 'QA', 'LU', 'MT', 'CY', 'IS'];
  if (!citiesNotRequired.includes(countryCode)) {
    schema = schema.refine((data) => data.city != null && data.city.length > 0, { path: ['city'], message: 'City is required for this country' });
  }

  // State required for specific countries
  const statesRequired = ['US', 'CA', 'AU', 'MX', 'BR', 'IN'];
  if (statesRequired.includes(countryCode)) {
    schema = schema.refine((data) => data.state != null && data.state.length > 0, { path: ['state'], message: 'State/Province is required for this country' });
  }

  // Postal code format validation
  const postalPatterns: Record<string, RegExp> = {
    US: /^\d{5}(-\d{4})?$/,
    CA: /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i,
    GB: /^[A-Z]{1,2}\d{1,2}[A-Z\d]?\s?\d[A-Z]{2}$/i,
    SG: /^\d{6}$/,
    JP: /^\d{3}-\d{4}$/,
  };

  if (postalPatterns[countryCode]) {
    schema = schema.refine(
      (data) => {
        if (!data.postalCode) return true;
        return postalPatterns[countryCode]!.test(data.postalCode);
      },
      { path: ['postalCode'], message: `Invalid postal code format for ${countryCode}` },
    );
  }

  return schema;
}

// Complete address schema (optional but if provided must be complete)
export const completeAddressSchema = z.union([z.null(), z.undefined(), baseAddressSchema.strict()]).optional();

export type Address = z.infer<typeof baseAddressSchema> | null;
```

### profile.schemas.ts

```typescript
import { z } from 'zod';
import { genderWithDescriptionSchema } from './gender.schemas';
import { dateOfBirthSchema } from './dob.schemas';
import { e164PhoneSchema } from './phone.schemas';
import { completeAddressSchema } from './address.schemas';

export const updateProfileSchema = z
  .object({
    firstName: z.string().min(1).max(50).optional(),
    lastName: z.string().min(1).max(50).optional(),
    gender: z.enum(['male', 'female', 'non-binary', 'prefer-not-to-say', 'prefer-to-describe']).optional().nullable(),
    genderDescription: z.string().max(100).optional().nullable(),
    dateOfBirth: dateOfBirthSchema,
    phoneNumber: e164PhoneSchema,
    address: completeAddressSchema,
  })
  .strict();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
```

---

## State Transitions & Constraints

### Address State Machine

```
Address = Null (no address)
    ├─→ Complete { country, street, city?, state?, postalCode } (valid address)
    └─→ Invalid (throws validation error if incomplete)

Rules:
- Null → Complete: Valid (all required fields provided)
- Null → Null: Valid (no change)
- Complete → Complete: Valid (update with all required fields)
- Complete → Null: Valid (clear entire address)
- Complete → Partial: Invalid (city without street, etc.)
```

### Phone Number State Machine

```
Phone = Null (no phone)
    ├─→ Valid E.164 { +[CC][NN] } (valid international number)
    └─→ Invalid (throws validation error)

Rules:
- Null → Valid E.164: Valid
- Null → Null: Valid (no change)
- Valid → Valid: Valid (change country/number)
- Valid → Null: Valid (clear phone)
- Valid → Invalid: Invalid (fails validation)
```

### DOB State Machine

```
DOB = Null (no DOB)
    ├─→ Valid YYYY-MM-DD (age 13-130) (valid date)
    └─→ Invalid (throws validation error)

Rules:
- Null → Valid: Valid (if within 13-130 year range)
- Null → Null: Valid (no change)
- Valid → Valid: Valid (update to new date)
- Valid → Null: Valid (clear DOB)
- Valid → Future: Invalid (cannot be in future)
- Valid → < 13yo: Invalid (below minimum age)
- Valid → > 130yo: Invalid (above maximum age)
```

---

## Backward Compatibility

**No Breaking Changes**:

- All new fields are optional at document level
- Existing user profiles without new fields continue to function
- Queries that don't touch new fields unaffected
- No data migration needed for existing users

**Migration Path** (if needed in future):

```javascript
// One-time migration to add field defaults to all docs
db.users.updateMany({ dateOfBirth: { $exists: false } }, { $set: { dateOfBirth: null } });
```

---

## Relationship to Existing Features

**Existing Profile Fields**:

- firstName, lastName, email: Unchanged
- User authentication: Unchanged (Firebase)
- Session management: Unchanged
- RBAC: Unchanged

**New Data **Not** Used For**:

- Age verification (self-reported only)
- Content filtering (not in this feature)
- Phone verification/SMS (not in this feature)
- Address verification (not in this feature)
- Public display (privacy: stored but not shown to other users)

---

## Summary

This data model extends the User Profile with four optional field groups (gender, dateOfBirth, phoneNumber, address), each with specific validation rules, storage formats, and internationalization support. All fields are optional individually, but address has an "all or nothing" constraint requiring either null or complete data. The model maintains full backward compatibility and leverages shared Zod schemas in libs/validation for consistent validation across frontend and backend.
