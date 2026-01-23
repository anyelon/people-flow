# Phase 0 Research: Gender, DOB, Phone, Address Profile Extension

**Date**: 2026-01-22 | **Branch**: `002-profile-gender-dob`

## Research Overview

This document resolves all NEEDS CLARIFICATION items and documents best practices for implementing international phone numbers, date of birth validation, and address field support.

---

## 1. Phone Number Implementation (E.164 Format with libphonenumber-js)

### Decision

**Store**: E.164 format single string in MongoDB (`VARCHAR(15)`)
**Validate**: libphonenumber-js v1.12.34+
**UI Pattern**: Country dropdown with flags + national number input
**Parse on Load**: Extract country code and national number from E.164 to auto-populate UI

### Rationale

- **E.164 Industry Standard**: Established by ITU, used by Twilio, Vonage, Bandwidth, Plivo, Sinch
- **Data Consistency**: Single normalized format eliminates duplicates (`(123) 456-7890` vs `123-456-7890`)
- **Global Uniqueness**: Each number unique worldwide with 15-digit maximum
- **System Compatibility**: Required by CRMs, helpdesks, third-party APIs
- **libphonenumber-js**: 1,250+ npm dependents, comprehensive country rules, TypeScript support, 145KB footprint

### Alternatives Considered

**Separate Country Code + National Number Fields**

- Rejected: More complex logic, potential redundancy, maintenance overhead
- E.164 single string is current best practice (2025-2026)

### Implementation Details

**Frontend Flow (Next.js 16 Client Component)**:

1. Parse stored E.164 (e.g., `+14155552671`) → Extract country (`US`) + national number (`4155552671`)
2. Auto-select country in dropdown, populate number field with national number only
3. Normalize user input (remove formatting: spaces, dashes, parentheses → numeric only)
4. Validate combined country + number using `isValidPhoneNumber(nationalNumber, countryCode)`
5. On save: Combine country code + number → parse to E.164 → send to API

**Backend API (Fastify)**:

- Validate E.164 format at API boundary using Zod schema
- Store as single string in MongoDB
- Return E.164 from API, frontend handles parsing for display

**Handling Country Code Changes**:

- If user changes country dropdown after entering number: clear number field
- Don't revalidate against new country (prevents confusion)
- Prompt user to re-enter for new country

**Normalization**:

- Remove all non-numeric characters: `(415) 555-2671` → `4155552671`
- Combine with country calling code: `+1 4155552671`
- Validate combined format with libphonenumber-js

**Country Rules Support**:

- libphonenumber-js handles: varying digit counts (4-15), area codes, formatting by country, extensions
- Metadata levels available: "core" (10KB), "min" (35KB), "mobile" (100KB), "max" (145KB)
- For MVP: "min" metadata sufficient for international validation

### Libraries & Tools

| Package                  | Version  | Purpose                                 |
| ------------------------ | -------- | --------------------------------------- |
| libphonenumber-js        | ^1.12.34 | Validation, parsing, formatting         |
| country-flag-icons       | ^6.14.0+ | SVG flag icons for dropdown (optional)  |
| react-phone-number-input | Latest   | Drop-in component with flags (optional) |

**Zod Validation Schema** (Shared Library):

```typescript
export const e164PhoneSchema = z
  .string()
  .regex(/^\+[1-9]\d{1,14}$/, 'Invalid phone number format')
  .refine((value) => isValidPhoneNumber(value), 'Invalid phone number for the selected country');
```

**UI Display Format**: "🇺🇸 United States +1" (Flag + Country Name + Code)

- Alphabetical ordering by country name
- Searchable dropdown (essential for 200+ countries)
- Auto-populate on load from E.164 format

---

## 2. Date of Birth Validation (ISO 8601 + date-fns)

### Decision

**Storage**: ISO 8601 date string (YYYY-MM-DD) in MongoDB
**Validation Library**: date-fns (age calculation), Zod (schema validation)
**UI Pattern**: Single calendar date picker component
**No Timezone**: DOB is date-only, omit time entirely

### Rationale

- **ISO 8601 Simplicity**: Single format eliminates ambiguity internationally
- **Timezone-Irrelevant**: Date of birth same everywhere (no time component)
- **Easy Sorting/Comparison**: ISO 8601 format enables natural date ordering
- **Calendar Picker UI**: Intuitive visual interface for date selection
- **date-fns Accuracy**: `differenceInYears()` correctly accounts for whether birthday occurred this year
- **Leap Year Support**: Handled automatically by date-fns

### Alternatives Considered

**Three Separate Input Fields (Month, Day, Year)**

- Rejected: More complex form layout, additional validation per field, not as intuitive as visual calendar
- Calendar picker provides single, unified interface

**HTML5 `<input type="date">`**

- Rejected: Limited accessibility (screen reader issues), browser support inconsistent (Firefox/Safari)
- Modern calendar picker components provide better accessibility

### Edge Cases Handled

| Edge Case               | Solution                                                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **February 29**         | Store as Feb 29 when born in leap year. Age calculation auto-handles non-leap years (treats as Feb 28).                |
| **Century Years**       | Leap year rule: divisible by 400 = leap year. 1900, 2100 NOT leap years. Only 2000 is. Libraries handle automatically. |
| **Future Dates**        | Explicit validation: `date <= new Date()` rejects future dates.                                                        |
| **Century-Old Users**   | Cap at 130 years (biologically unrealistic) to catch data entry errors.                                                |
| **Minimum Age**         | Enforce 13+ for COPPA compliance. Adjust per jurisdiction.                                                             |
| **Locale Date Formats** | Accept input (MM/DD/YYYY vs DD/MM/YYYY), normalize to ISO 8601 for storage.                                            |

### Age Calculation Algorithm

```typescript
import { differenceInYears } from 'date-fns';

function calculateAge(dateOfBirth: Date): number {
  // Correctly accounts for whether birthday has occurred this year
  return differenceInYears(new Date(), dateOfBirth);
}
```

**Validation Rules**:

- Cannot be in future: `date <= new Date()`
- Minimum age 13 years
- Maximum age 130 years

### Implementation Details

**Zod Validation Schema**:

```typescript
export const dateOfBirthSchema = z
  .string()
  .pipe(z.coerce.date())
  .refine((date) => date <= new Date(), 'Date of birth cannot be in the future')
  .refine((date) => differenceInYears(new Date(), date) >= 13, 'Must be at least 13 years old')
  .refine((date) => differenceInYears(new Date(), date) <= 130, 'Please enter a valid date of birth');
```

**UI Pattern: Calendar Date Picker Component** (Accessibility WCAG 2.2 AA):

- Single date input with calendar widget for visual selection
- Display selected date in ISO 8601 format or user-friendly format (e.g., "Jan 15, 1990")
- Support keyboard navigation (arrow keys, Enter to select)
- Clear label: "Date of Birth"
- Validation error displayed below component
- Keyboard accessibility for screen readers (aria-label, aria-description)

**Locale Handling**:

- Accept input in user's locale format
- Normalize to ISO 8601 (YYYY-MM-DD) for storage
- Parse and display with `date-fns` locale support

### Libraries & Tools

| Library  | Purpose                                               |
| -------- | ----------------------------------------------------- |
| date-fns | Age calculation, date parsing, locale support         |
| Zod      | Schema validation with `.pipe()` and `.coerce.date()` |

---

## 3. International Address Validation

### Decision

**Data Model**: Optional address with conditional required fields
**Country-Specific**: Fields required depend on country (no state for Singapore, required for US)
**Validation**: Zod schema-based with country-specific regex patterns
**Unicode Support**: MongoDB UTF-8 with NFC normalization
**MVP Scope**: Schema validation only (no external API calls)

### Rationale

- **Schema-Based Validation**: Fast, no external dependencies, type-safe with Zod
- **Optional but Complete**: Aligns with spec requirement—if address provided, all fields must be complete
- **Country-Specific Rules**: Different countries have different requirements (Singapore has no states, Brazil requires neighborhood)
- **Unicode Support**: MongoDB UTF-8 handles Chinese, Arabic, Cyrillic, Greek, Devanagari, Thai natively
- **Future-Proof**: Can add postal code regex patterns and external validation later without changing architecture

### Alternatives Considered

**Google Maps Address Validation API**

- Rejected for MVP: Cost (~$0.01-0.02 per lookup), overkill for optional field
- Recommended only if: Address becomes required or you ship products (e-commerce)

**Smarty Address Validation**

- Better than Google, but unnecessary for MVP
- Consider for Phase 2 if address verification becomes requirement

### Countries Without State/Province Division

**City-States**: Singapore, Monaco, Hong Kong, Bahrain, Qatar, UAE
**Small Countries**: Luxembourg, Malta, Cyprus, Iceland
**Island Nations**: Bermuda, Cayman Islands

These countries require: street, city (optional or auto-filled), postal code only.

### Country-Specific Field Requirements

| Region        | Required Fields                        | Optional          | Notes                          |
| ------------- | -------------------------------------- | ----------------- | ------------------------------ |
| **USA**       | Street, City, State, ZIP               | Apt/Suite         | 5 or 9 digits ZIP              |
| **Canada**    | Street, City, Province, PC             | Apt/Suite         | A1A 1A1 format                 |
| **UK**        | Street, City, Postcode                 | County            | SW1A 1AA format                |
| **Singapore** | Street, Postcode                       | None              | No city/state; 6 digits        |
| **Germany**   | Street, City, Postcode                 | None              | 5 digits                       |
| **Japan**     | Street, City, Postcode                 | None              | 7 digits; show postcode first  |
| **China**     | Street, City, Province                 | Postcode optional | Hierarchical structure         |
| **Brazil**    | Street, City, State, ZIP, Neighborhood | None              | Neighborhood (bairro) required |

### Postal Code Formats (Sample)

| Region    | Format                | Length | Example           |
| --------- | --------------------- | ------ | ----------------- |
| USA       | 5 digits + optional 4 | 5-9    | 10001, 90210-1234 |
| UK        | Alphanumeric          | 6-8    | SW1A 1AA          |
| Canada    | Alphanumeric          | 6      | K1A 0B1           |
| Germany   | 5 digits              | 5      | 10115             |
| Japan     | 7 digits              | 7      | 100-0001          |
| Australia | 4 digits              | 4      | 2000              |
| Singapore | 6 digits              | 6      | 238801            |

### Unicode Support Implementation

**Storage**: MongoDB uses UTF-8 by default

- Supports Chinese (Simplified/Traditional), Arabic, Cyrillic, Greek, Devanagari, Thai, Korean
- No special configuration needed

**Normalization**: Unicode NFC (Normalization Form C)

- Ensures "café" and "café" (different Unicode representations) treated identically
- Applied before storage and comparison

**Validation**: Allow mixed scripts

- International addresses commonly mix scripts: "123 Main Street, 北京"
- Reject only zero-width and control characters (security)
- Store original script (no transliteration needed)

```typescript
const normalizeUnicode = (str: string): string => str.normalize('NFC');

export const streetSchema = z
  .string()
  .min(1)
  .max(255)
  .transform(normalizeUnicode)
  .refine((str) => !/[\u200B-\u200D\uFEFF]/.test(str), 'Address contains invalid hidden characters');
```

### Edge Cases

**Military Addresses (USA)**:

- Format: Unit Number, APO/FPO/DPO, Area Code (AA/AE/AP), ZIP
- No city, state, or country fields
- Area codes: AA (Americas), AE (Europe/Middle East/Africa), AP (Pacific)

**PO Box Addresses**:

- Commonly used in UK, Australia, developing nations
- Format: "PO Box 1234, City, Postal Code"
- Store as alternative via `_addressType: 'po-box'`

**China**:

- Postal codes optional in many rural areas
- City hierarchy (Province > City > District > Street) more reliable
- District field may be required

**Japan**:

- Show postal code **first** in forms
- 7-digit format (100-0001)
- Very precise—often identifies single building
- No street names in traditional areas; house number + postal code sufficient

**Brazil**:

- Mandatory neighborhood (bairro) field
- CEP (postal code) mandatory but format varies
- Street numbering optional in some areas

### Validation Approach: Multi-Layer

**Layer 1: Client-Side (Next.js Form)**

- Show/hide fields based on selected country
- Provide placeholder text for postal code format per country
- Real-time feedback

**Layer 2: Server-Side (Fastify + Zod)**

- Validate country-specific required fields
- Postal code regex validation per country
- Unicode normalization

**Layer 3: Database (Optional)**

- MongoDB schema validation for document structure
- Not recommended for complex business logic (handle in application)

**No External API Calls for MVP**: Schema validation sufficient

- Matches requirement: "optional but if provided must be complete"
- Fast (Zod optimized)
- No postal service verification needed
- Future enhancement: Consider Smarty API (~$0.01-0.02/lookup) if address becomes required

### Implementation Details

**Zod Schema** (Country-Specific):

```typescript
const postalCodePatterns: Record<string, RegExp> = {
  US: /^\d{5}(-\d{4})?$/,
  SG: /^\d{6}$/,
  GB: /^[A-Z]{1,2}\d{1,2}[A-Z\d]?\s?\d[A-Z]{2}$/i,
  JP: /^\d{3}-\d{4}$/,
};

export function createCountrySpecificAddressSchema(countryCode: string) {
  let schema = baseAddressSchema;

  // Add country-specific validations
  if (!['SG', 'HK', 'MO'].includes(countryCode)) {
    schema = schema.refine((data) => data.city != null, { path: ['city'], message: 'City required for this country' });
  }

  if (postalCodePatterns[countryCode]) {
    schema = schema.refine(
      (data) => {
        if (!data.postalCode) return true;
        return postalCodePatterns[countryCode]!.test(data.postalCode);
      },
      { path: ['postalCode'], message: 'Invalid postal code format' },
    );
  }

  return schema;
}
```

**Data Normalization**:

- Country codes: ALWAYS uppercase (ISO 3166-1 alpha-2)
- Postal codes: UPPERCASE (UK, Canada conventions)
- Street/City names: Title Case preferred, accept any case
- Multiple spaces: Collapse to single space
- Special characters: Preserve apostrophes, hyphens, accents; reject zero-width chars

---

## 4. Gender Implementation (Inclusive Options)

### Decision

**Options**: Male, Female, Non-binary, Prefer not to say, Prefer to self-describe (with optional text field)
**Storage**: Single string enum + optional free text for self-describe
**UI**: Dropdown or radio button group with optional text field
**Validation**: Zod enum with optional text field

### Rationale

- **Inclusive Design**: Options for non-binary identities follow best practices (2026)
- **Optional Self-Describe**: Allows flexibility beyond predefined options
- **Simple Storage**: Single enum value + optional text string

### Implementation

```typescript
export const genderSchema = z.object({
  gender: z.enum(['male', 'female', 'non-binary', 'prefer-not-to-say', 'prefer-to-describe']).optional(),
  genderDescription: z.string().max(100).optional(),
});
```

---

## 5. Technology Stack Summary

### Frontend (Next.js 16 Admin App)

| Technology         | Purpose                         |
| ------------------ | ------------------------------- |
| React 19           | UI components                   |
| shadcn/ui          | Pre-built accessible components |
| Tailwind CSS 3     | Styling                         |
| libphonenumber-js  | Phone validation/parsing        |
| date-fns           | Date calculations               |
| country-flag-icons | Flag icons for phone dropdown   |
| Zod                | Schema validation               |

### Backend (Fastify API)

| Technology            | Purpose            |
| --------------------- | ------------------ |
| Fastify               | REST API framework |
| MongoDB native driver | Database           |
| Zod                   | Schema validation  |
| libphonenumber-js     | Phone validation   |
| Firebase Admin SDK    | Session validation |

### Shared Libraries

| Library                  | Purpose                                          |
| ------------------------ | ------------------------------------------------ |
| @my-workspace/validation | Shared Zod schemas (gender, dob, phone, address) |

---

## 6. Performance & Constraints

**Performance Targets** (from spec):

- Form submission: <500ms
- Validation feedback: <1s

**Constraints**:

- Backward compatibility: Existing user profiles must not break with new optional fields
- International support: All locales, all countries, Unicode characters
- Bundle size: libphonenumber-js with "min" metadata (~35KB) acceptable

**No Special Considerations**:

- No encryption needed for DOB/gender/address (same protection level as firstName/lastName)
- No age verification process needed (users self-report)
- No address verification against postal databases needed
- No SMS/phone verification needed

---

## 7. Testing Strategy (TDD)

### Unit Tests (Jest)

- **Phone validation**: Valid/invalid formats, E.164 parsing, country rules
- **DOB validation**: Age calculations, leap years, boundary conditions (13-year-old, 130-year-old)
- **Address validation**: Country-specific required fields, postal codes, Unicode normalization
- **Gender validation**: Enum values, optional self-describe text

### Component Tests (testcontainers)

- MongoDB integration: Save/retrieve profile with new fields
- API endpoints: POST/PATCH profile with full validation
- Firebase session validation: Authenticated requests only

### E2E Tests (Playwright)

- Complete profile form: Add/update all new fields, data persistence
- Validation feedback: Error messages for invalid inputs
- Country-specific flows: Phone dropdown, address field visibility
- International addresses: Chinese, Arabic, Cyrillic character storage

---

## 8. Migration & Backward Compatibility

**No Breaking Changes**:

- All new fields optional
- Existing user profiles continue to function
- No data loss or corruption
- Can enable/disable fields per user or globally

---

## Sources Referenced

- Twilio, Vonage, Bandwidth, Plivo, Sinch (E.164 industry practice)
- libphonenumber-js v1.12.34+ documentation
- date-fns documentation
- Google libaddressinput metadata
- Smarty address validation research
- USPS military address formats
- MongoDB UTF-8 and collation support
- WCAG 2.1 AA accessibility guidelines
- Zod schema validation documentation

---

## Implementation Readiness

✅ **Phone Numbers**: Ready to implement with libphonenumber-js + country dropdown UI pattern
✅ **Date of Birth**: Ready to implement with three-field input + date-fns validation
✅ **Address**: Ready to implement with country-specific schema validation (no external APIs)
✅ **Gender**: Ready to implement with enum + optional text field
✅ **Testing**: TDD strategy clear with unit + component + E2E coverage
✅ **No Blockers**: All clarifications resolved, no unknowns remain
