# Quickstart: Extended Profile Fields Implementation

**Branch**: `002-profile-gender-dob` | **Date**: 2026-01-22

## Overview

This quickstart provides step-by-step guidance for implementing gender, date of birth, phone number, and address fields in the user profile.

## Key Technologies

| Component         | Technology           | Version  |
| ----------------- | -------------------- | -------- |
| Phone Validation  | libphonenumber-js    | ^1.12.34 |
| Date Calculation  | date-fns             | ^3.0.0+  |
| Phone UI          | country-flag-icons   | ^6.14.0+ |
| Schema Validation | Zod                  | ^3.22+   |
| Frontend          | Next.js 16, React 19 | -        |
| Backend           | Fastify              | -        |
| Database          | MongoDB              | -        |

## Architecture Overview

### Layers

```
┌─────────────────────────────────────────────────┐
│ Frontend (Next.js 16 - apps/admin)              │
│  • PersonalSection: Gender, DOB, Phone inputs   │
│  • AddressSection: Country-specific form        │
│  • lib/phone-formatter.ts: E.164 ↔ UI format    │
│  • lib/address-normalizer.ts: Validation prep   │
└────────────────────────────────────────────────┐
         │ Server Actions
         ▼
┌─────────────────────────────────────────────────┐
│ Backend (Fastify - apps/admin-api)              │
│  • /api/users/me [GET, PATCH]                   │
│  • Zod validation at API boundary               │
│  • MongoDB persistence                          │
└─────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│ Shared Validation (libs/validation)             │
│  • libs/validation/src/lib/schemas/             │
│    - gender.schemas.ts                          │
│    - dob.schemas.ts                             │
│    - phone.schemas.ts                           │
│    - address.schemas.ts                         │
│    - profile.schemas.ts                         │
└─────────────────────────────────────────────────┘
```

## Implementation Checklist

### Phase 1: Setup & Dependencies

- [ ] Install phone validation library

  ```bash
  npm install libphonenumber-js country-flag-icons
  ```

- [ ] Verify existing dependencies

  ```bash
  npm ls zod date-fns
  ```

- [ ] Create schema files in libs/validation
  ```bash
  touch libs/validation/src/lib/schemas/{gender,dob,phone,address,profile}.schemas.ts
  ```

### Phase 2: Backend (Fastify API)

- [ ] Extend User entity with new optional fields
  - File: `apps/admin-api/src/features/user/entities/user.entity.ts`
  - Add properties: `gender`, `genderDescription`, `dateOfBirth`, `phoneNumber`, `address`

- [ ] Update User DTO for API responses
  - File: `apps/admin-api/src/features/user/dtos/user.dto.ts`
  - Include new fields in `UserDto`

- [ ] Create/update profile endpoint validation
  - File: `apps/admin-api/src/features/user/routes/profile.routes.ts`
  - Use Zod schemas for request validation
  - Import from `libs/validation`

- [ ] Extend MongoDB User schema
  - File: `apps/admin-api/src/features/user/persistence/user.repository.ts`
  - Add field validators in MongoDB schema

- [ ] Add server-side validation middleware
  - Validate E.164 phone format
  - Validate DOB age (13-130 years)
  - Validate country-specific address rules
  - Return structured validation errors

### Phase 3: Shared Validation Library

- [ ] Create `gender.schemas.ts`

  ```typescript
  // Enum: male, female, non-binary, prefer-not-to-say, prefer-to-describe
  // Conditional: If prefer-to-describe, genderDescription required
  ```

- [ ] Create `dob.schemas.ts`

  ```typescript
  // Format: YYYY-MM-DD
  // Validation: Not future, age 13-130, leap year support
  // Library: date-fns differenceInYears()
  ```

- [ ] Create `phone.schemas.ts`

  ```typescript
  // Format: E.164 (+[CC][NN])
  // Validation: libphonenumber-js isValidPhoneNumber()
  // Max length: 15 characters
  ```

- [ ] Create `address.schemas.ts`

  ```typescript
  // Country-specific required fields
  // Postal code regex by country
  // Unicode normalization (NFC)
  // Reject zero-width characters
  ```

- [ ] Create `profile.schemas.ts`
  ```typescript
  // Combine all schemas into updateProfileSchema
  // Export types: UpdateProfileInput, UpdateProfileResponse
  ```

### Phase 4: Frontend Components

- [ ] Extend PersonalSection component
  - File: `apps/admin/src/components/profile/PersonalSection/index.tsx`
  - Add Gender input (dropdown or radio)
  - Add DOB input (calendar date picker component)
  - Add Phone input (country dropdown with flags + number field)
  - Fetch from Server Action: `getProfileServerSide()`
  - Update via Server Action: `updateProfileAction()`

- [ ] Create AddressSection component (NEW)
  - File: `apps/admin/src/components/profile/AddressSection/index.tsx`
  - Country dropdown (searchable list of countries)
  - Conditional field visibility (based on selected country)
  - Street, Street2, City, State, Postal Code, District, Neighborhood fields
  - Country-specific placeholder text and validation messages
  - Unicode character support

- [ ] Create phone-formatter utility (NEW)
  - File: `apps/admin/src/lib/phone-formatter.ts`
  - `parseE164ToUI(e164: string)`: Extract country code and national number
  - `formatUIToE164(countryCode: string, nationalNumber: string)`: Combine and validate
  - `normalizePhoneInput(input: string)`: Remove formatting characters

- [ ] Create address-normalizer utility (NEW)
  - File: `apps/admin/src/lib/address-normalizer.ts`
  - `normalizeUnicode(str: string)`: Apply NFC normalization
  - `validateAddressFields(address: Address, country: string)`: Country-specific validation
  - `formatAddressForStorage(address: Address)`: Prepare for API

- [ ] Update existing profile form
  - File: `apps/admin/src/app/profile/profile-content.tsx` or similar
  - Add PersonalSection and AddressSection to profile tabs
  - Integrate form submission with updateProfileAction()
  - Display validation errors per field
  - Show success/error toast notifications

### Phase 5: Server Actions (Next.js)

- [ ] Create or update profile server actions
  - File: `apps/admin/src/lib/server/profile-actions.ts`
  - `getProfileServerSide()`: Fetch user profile (GET /api/users/me)
  - `updateProfileAction(formData)`: Update profile (PATCH /api/users/me)
  - Use updateProfileSchema from libs/validation
  - Return validation errors if schema fails
  - Handle API errors (400, 401, 500)

### Phase 6: Testing (TDD First!)

#### Unit Tests (Jest)

- [ ] Phone formatter tests
  - File: `apps/admin/src/lib/phone-formatter.spec.ts` (co-located with source)
  - E.164 parsing: `+14155552671` → { country: 'US', number: '4155552671' }
  - E.164 formatting: { country: 'US', number: '4155552671' } → `+14155552671`
  - Normalization: `(415) 555-2671` → `4155552671`
  - Various country formats: US, UK, Singapore, Japan, etc.

- [ ] Date of birth tests
  - File: `libs/validation/src/lib/schemas/dob.schemas.spec.ts` (co-located with source)
  - Age calculation: Correct for birthdays not yet occurred
  - Leap year: Feb 29 → correct age on Feb 28 in non-leap years
  - Boundaries: 13-year-old, 130-year-old, future dates, invalid dates

- [ ] Address validation tests
  - File: `libs/validation/src/lib/schemas/address.schemas.spec.ts` (co-located with source)
  - Country-specific required fields: US requires state, SG doesn't
  - Postal code regex: US format, UK format, Japan format, etc.
  - Unicode: Chinese, Arabic, Cyrillic characters
  - Edge cases: Military addresses, PO boxes

- [ ] Gender validation tests
  - File: `libs/validation/src/lib/schemas/gender.schemas.spec.ts` (co-located with source)
  - Valid options: All enum values
  - Conditional required: If prefer-to-describe, description must exist

#### Component Tests (testcontainers - Separate App)

- [ ] Profile update endpoint tests
  - File: `apps/admin-api-component-tests/src/tests/profile.component.spec.ts` (NEW)
  - Uses testcontainers for MongoDB and Firebase Emulator
  - PATCH /api/users/me with new fields (gender, dob, phone, address)
  - MongoDB persistence: Fields saved and retrieved
  - Validation: Invalid phone → 400 error with field-specific message
  - Validation: Invalid DOB → 400 error with field-specific message
  - Validation: Address country-specific rules → proper errors
  - Session validation: Unauthorized → 401 without valid session

#### E2E Tests (Playwright)

- [ ] Profile form E2E tests
  - File: `apps/admin-e2e/profile-form.spec.ts` (new)
  - User can add gender, DOB, phone, address
  - User can update existing values
  - User can clear optional fields
  - Validation feedback appears for invalid inputs
  - Data persists after page refresh
  - Phone country dropdown shows flags
  - Address fields appear/disappear based on country

### Phase 7: Documentation

- [ ] Update CLAUDE.md with learnings
  - Document any gotchas encountered
  - Record best practices discovered
  - Update technology recommendations

- [ ] Add inline code comments
  - Phone formatter: E.164 format explanation
  - Address validator: Country-specific rules explanation
  - DOB calculation: Leap year edge case explanation

## Implementation Order (By Priority)

### Priority 1 (User Story 1 - Add Personal Information)

1. ✅ Create shared validation schemas (gender, dob, phone, address)
2. ✅ Backend: Extend User entity and DTO
3. ✅ Backend: Update /api/users/me [PATCH] endpoint with validation
4. ✅ Frontend: Update PersonalSection with gender input
5. ✅ Frontend: Add phone formatter and phone input
6. ✅ Frontend: Add AddressSection with country-specific fields
7. ✅ Server Action: Update updateProfileAction() to handle new fields
8. ✅ Tests: Unit tests for all validators

### Priority 2 (User Story 2 - Update Information)

1. ✅ Frontend: Existing update flow now handles all new fields
2. ✅ Backend: Profile update endpoint fully supports new fields
3. ✅ Tests: Component tests for API update with new fields

### Priority 3 (User Story 3 - Validation Feedback)

1. ✅ Frontend: Display field-specific error messages
2. ✅ Backend: Return structured validation errors
3. ✅ Frontend: Highlight invalid fields in red
4. ✅ Tests: E2E tests for validation feedback

## Testing Commands

```bash
# Run all tests for the feature
npx nx run-many --target test --projects "admin-api,admin,validation" --watch

# Run specific test file
npx nx test admin-api -- profile.component.spec.ts

# Run E2E tests
npx nx e2e admin-e2e -- profile-form.spec.ts

# Run linting
npx nx lint admin
npx nx lint admin-api
npx nx lint validation

# Check types
npx nx typecheck admin
npx nx typecheck admin-api
```

## Common Patterns

### Pattern 1: Phone Validation Flow

```typescript
// Frontend
const e164 = parseUIToE164(countryCode, nationalNumber);
// → "+14155552671"

// Backend
const isValid = isValidPhoneNumber(e164);
// → true/false

// Storage
db.users.updateOne({ _id: userId }, { phoneNumber: e164 });
```

### Pattern 2: Address Country-Specific Rendering

```typescript
// Get required fields for country
const fields = ADDRESS_FORMAT[selectedCountry];
// → ['street', 'city', 'state', 'postalCode'] for US
// → ['street', 'postalCode'] for SG

// Render only required fields
fields.map(field => <AddressField key={field} field={field} />)
```

### Pattern 3: DOB Calculation

```typescript
const age = differenceInYears(new Date(), dateOfBirth);
const isValid = age >= 13 && age <= 130;
```

## Deployment Checklist

- [ ] All tests passing (unit, component, E2E)
- [ ] Linting passes: `npx nx lint admin admin-api validation`
- [ ] Type checking passes: `npx nx typecheck admin admin-api`
- [ ] No TypeScript strict mode violations
- [ ] Documentation updated in CLAUDE.md
- [ ] No console warnings in development
- [ ] API contracts documented in OpenAPI schema
- [ ] Accessibility: Keyboard navigation tested, ARIA labels present
- [ ] Mobile: Form renders correctly on small screens
- [ ] Internationalization: Unicode characters display correctly

## Troubleshooting

### Issue: Phone validation failing for valid numbers

**Solution**: Check if libphonenumber-js metadata is loaded. Use "min" metadata level for MVP.

### Issue: Address fields not showing/hiding based on country

**Solution**: Verify ADDRESS_FORMAT mapping includes all selected countries.

### Issue: DOB validation rejecting valid ages

**Solution**: Ensure birthday already occurred this year—use `date-fns.differenceInYears()` for accuracy.

### Issue: Unicode characters not storing correctly

**Solution**: Verify MongoDB UTF-8 encoding. Apply Unicode NFC normalization before storage.

### Issue: E2E tests timing out

**Solution**: Ensure services health check passes (Firebase Emulator, MongoDB). See E2E-SETUP.md.

## Next Steps After Implementation

1. **User Stories 2 & 3 Complete**: Core feature MVP ready
2. **Phase 2 Enhancements** (not in scope):
   - Address autocomplete (Google Places API)
   - Phone number verification (SMS)
   - Age-based content filtering
   - Multiple addresses per user
3. **Monitoring**: Track form submission success rate, validation error frequency
4. **User Feedback**: Iterate on UI based on user testing

## Key Files Summary

| File                                                                 | Purpose                                 |
| -------------------------------------------------------------------- | --------------------------------------- |
| `libs/validation/src/lib/schemas/*.ts`                               | Shared Zod schemas (frontend + backend) |
| `apps/admin-api/src/features/user/entities/user.entity.ts`           | Backend domain model                    |
| `apps/admin-api/src/features/user/routes/profile.routes.ts`          | API endpoint implementation             |
| `apps/admin/src/components/profile/PersonalSection/`                 | Gender, DOB, Phone UI                   |
| `apps/admin/src/components/profile/AddressSection/`                  | Address country-specific UI             |
| `apps/admin/src/lib/phone-formatter.ts`                              | E.164 parsing/formatting                |
| `apps/admin/src/lib/server/profile-actions.ts`                       | Server Actions                          |
| `specs/002-profile-gender-dob/contracts/openapi-profile-update.json` | API contract                            |

---

For detailed implementation specifics, see:

- **data-model.md**: Complete data structure and validation rules
- **research.md**: Technology research and best practices
- **openapi-profile-update.json**: API contract and schema definitions
