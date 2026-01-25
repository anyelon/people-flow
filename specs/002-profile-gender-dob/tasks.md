# Implementation Tasks: Add Gender, Date of Birth, Address, and Phone Number to User Profile

**Feature**: `002-profile-gender-dob`
**Branch**: `002-profile-gender-dob`
**Date Generated**: 2026-01-22
**TDD Approach**: MANDATORY - All business logic driven by failing tests first

## Executive Summary

This feature extends the user profile with 4 optional field groups: gender, date of birth, phone number, and address. Implementation follows a layered approach:

- **Phase 1**: Shared validation library setup (business logic)
- **Phase 2**: Backend API & MongoDB schema updates
- **Phase 3 (P1)**: Add Personal Information (core feature)
- **Phase 4 (P2)**: Update Existing Information
- **Phase 5 (P3)**: Validation Feedback & Polish

**MVP Scope**: User Story 1 (P1) - Add personal information with form UI and API integration.

---

## User Story Overview

| User Story                       | Priority | MVP?       | Dependencies | Est. Tasks |
| -------------------------------- | -------- | ---------- | ------------ | ---------- |
| US1: Add Personal Information    | P1       | ✅ YES     | Phase 1, 2   | 12         |
| US2: Update Existing Information | P2       | ⭕ PHASE 2 | US1          | 4          |
| US3: Validation Feedback         | P3       | ⭕ PHASE 2 | US1          | 6          |

---

## Task Dependencies & Execution Flow

```
Phase 1: Shared Validation (BLOCKING for all stories)
  ├─ Gender schemas
  ├─ DOB schemas
  ├─ Phone schemas
  └─ Address schemas
       ↓
Phase 2: Backend Infrastructure (BLOCKING for all stories)
  ├─ MongoDB schema updates
  ├─ User entity extensions
  ├─ DTO updates
  └─ API endpoint (PATCH /api/users/me)
       ↓
Phase 3 (US1): Add Personal Information [MVP SCOPE]
  ├─ [P] PersonalSection component
  ├─ [P] AddressSection component
  ├─ [P] Phone formatter utility
  ├─ [P] Address normalizer utility
  ├─ Server Actions (getProfile, updateProfile)
  └─ E2E tests (profile form)
       ↓
Phase 4 (US2): Update Existing Information
  └─ Leverages Phase 3 + Phase 2 (no new components needed)
       ↓
Phase 5 (US3): Validation Feedback
  ├─ Error message UI
  ├─ Real-time validation indicators
  └─ Form submission prevention on errors
```

**Parallel Opportunities**:

- Phase 3: PersonalSection & AddressSection can be built in parallel (different components, no dependencies)
- Phase 3: Phone formatter & address normalizer can be built in parallel (utility functions, no dependencies)

---

## Phase 1: Shared Validation Library Setup

**Goal**: Create reusable Zod schemas for all business logic (gender, DOB, phone, address)

**Independent Test Criteria**:

- ✅ All schemas available in `libs/validation/src/lib/schemas/`
- ✅ All schemas export TypeScript types via `z.infer<>`
- ✅ All schemas used by frontend AND backend (proving they're truly shared)

### Tasks

- [ ] T001 Create gender.schemas.ts with inclusive options in `libs/validation/src/lib/schemas/gender.schemas.ts`
  - Enum: male, female, non-binary, prefer-not-to-say, prefer-to-describe
  - Conditional: If prefer-to-describe, description (1-100 chars) is required
  - Export type: `Gender`, `GenderWithDescription`

- [ ] T002 Create dob.schemas.ts with age validation in `libs/validation/src/lib/schemas/dob.schemas.ts`
  - Format: ISO 8601 date (YYYY-MM-DD)
  - Validation: Not future, age 13-120, leap year support
  - Use date-fns `differenceInYears()` for age calculation
  - Export type: `DateOfBirth`

- [ ] T003 Create phone.schemas.ts with E.164 validation in `libs/validation/src/lib/schemas/phone.schemas.ts`
  - Format: E.164 (+[1-9]\d{1,14})
  - Validate using libphonenumber-js `isValidPhoneNumber()`
  - Export type: `PhoneNumber`

- [ ] T004 Create address.schemas.ts with country-specific rules in `libs/validation/src/lib/schemas/address.schemas.ts`
  - Base schema: country, street, city, state, postalCode, street2, district, neighborhood
  - Country-specific validation: US/CA require state, SG doesn't require city
  - Postal code regex per country: US /^\d{5}(-\d{4})?$/, SG /^\d{6}$/, etc.
  - Unicode NFC normalization
  - Reject zero-width characters
  - Export functions: `createCountrySpecificAddressSchema()`, `normalizeAddress()`
  - Export type: `Address`

- [ ] T005 Create profile.schemas.ts combining all schemas in `libs/validation/src/lib/schemas/profile.schemas.ts`
  - Schema: `updateProfileSchema` (firstName, lastName, gender, genderDescription, dateOfBirth, phoneNumber, address)
  - Export type: `UpdateProfileInput`, `UpdateProfileResponse`

- [ ] T006 Add all schemas to libs/validation exports in `libs/validation/src/index.ts`
  - Export all schema types and validators
  - Makes schemas available to both frontend and backend via import alias `@my-workspace/validation`

---

## Phase 2: Backend Infrastructure (Foundational)

**Goal**: Extend MongoDB User collection, API endpoint, and business logic to support new fields

**Independent Test Criteria**:

- ✅ MongoDB schema accepts new fields (gender, dob, phone, address)
- ✅ PATCH /api/users/me endpoint accepts and validates new fields
- ✅ API returns 400 with field-specific errors for invalid data
- ✅ API returns 401 for unauthenticated requests
- ✅ Data round-trips: POST → GET returns identical values

### Tasks

- [ ] T007 Extend User entity with new fields in `apps/admin-api/src/features/user/entities/user.entity.ts`
  - Add properties: gender, genderDescription, dateOfBirth, phoneNumber, address
  - Update constructor and serialization logic
  - Maintain backward compatibility (fields optional)

- [ ] T008 Update User DTO in `apps/admin-api/src/features/user/dtos/user.dto.ts`
  - Include new fields in response DTO
  - Map from entity to DTO
  - No changes to API contracts (use existing types)

- [ ] T009 Update MongoDB User schema in `apps/admin-api/src/features/user/persistence/user.repository.ts`
  - Add field validators for: gender, dateOfBirth, phoneNumber, address
  - Field constraints: gender regex, dob pattern ^\d{4}-\d{2}-\d{2}$, phone pattern ^\+[1-9]\d{1,14}$
  - Allow null/undefined for all fields (optional)
  - Add indexes: dateOfBirth, address.country, address.city+country (for future queries)

- [ ] T010 Extend PATCH /api/users/me endpoint in `apps/admin-api/src/features/user/routes/profile.routes.ts`
  - Accept new fields in request body (gender, genderDescription, dateOfBirth, phoneNumber, address)
  - Validate request using imported schemas from @my-workspace/validation
  - Return structured 400 errors with field-specific messages for validation failures
  - Return 401 if not authenticated (Firebase session invalid)
  - Return 200 with full updated profile on success
  - Persist to MongoDB using user repository
  - Handle concurrent updates (last-write-wins via updatedAt timestamp)

- [ ] T011 Update User repository to persist new fields in `apps/admin-api/src/features/user/persistence/user.repository.ts`
  - `updateUser()` method: Merge new fields with existing document
  - `getUserById()` method: Include new fields in response
  - Handle partial updates (only update provided fields, preserve others)

- [ ] T012 Create component test for profile update endpoint in `apps/admin-api-component-tests/src/tests/profile.component.spec.ts`
  - Setup: Create test user with Firebase session
  - Test: PATCH with valid gender → Returns 200 with updated value
  - Test: PATCH with valid DOB → Persists to MongoDB and retrieves correctly
  - Test: PATCH with valid E.164 phone → Stores and retrieves unchanged
  - Test: PATCH with valid address by country → Validates country-specific rules
  - Test: PATCH with invalid DOB (future date) → Returns 400 with error message
  - Test: PATCH with invalid phone (not E.164) → Returns 400 with error message
  - Test: PATCH with invalid address (missing required field) → Returns 400 with error message
  - Test: PATCH without session → Returns 401
  - Test: PATCH partial fields only → Updates only provided fields, preserves others

---

## Phase 3: User Story 1 - Add Personal Information (P1) [MVP SCOPE]

**Goal**: Enable users to add gender, DOB, phone, and address to their profile via form UI

**Acceptance Criteria** (from spec):

1. User can select gender, enter valid DOB, select country code with flag, enter phone, fill address fields
2. System saves all values and displays success confirmation
3. Data persists when page is refreshed
4. User can save partial fields (all are optional)
5. Phone dropdown shows country names with flags

**Independent Test Criteria**:

- ✅ PersonalSection component renders all inputs
- ✅ AddressSection component shows country-specific fields
- ✅ User can fill form, click save, see success message
- ✅ On page refresh, saved data appears in form
- ✅ Form submission calls server action with correct data format
- ✅ E2E test covers complete user flow

### Tasks

- [ ] T013 [P] [US1] Create PersonalSection component in `apps/admin/src/components/profile/PersonalSection/index.tsx`
  - Inputs: Gender (dropdown: male/female/non-binary/prefer-not-to-say/prefer-to-describe)
  - Inputs: Gender description (text, only show if prefer-to-describe selected)
  - Inputs: DOB (calendar date picker component)
  - Inputs: Phone (country dropdown with flags + national number input field, manual country selection)
  - Props: `initialUser: UserProfileResponse`
  - Props: `onSave: (data) => Promise<void>`
  - State: Loading, errors per field, success message
  - Behavior: Parse DOB from calendar picker to YYYY-MM-DD before submit, combine country+number to E.164 before submit
  - Accessibility: WCAG 2.2 AA (keyboard navigation for calendar, aria-labels, error indicators)

- [ ] T014 [P] [US1] Create AddressSection component in `apps/admin/src/components/profile/AddressSection/index.tsx`
  - Inputs: Country (searchable dropdown, ISO 3166-1 alpha-2)
  - Inputs: Street (required if address provided)
  - Inputs: Street2 (optional, apartment/suite)
  - Inputs: City (required if address provided, except city-states like SG)
  - Inputs: State (conditionally required for US/CA/AU/etc.)
  - Inputs: Postal Code (conditionally required, format varies by country)
  - Inputs: District, Neighborhood (optional, for specific countries)
  - Conditional rendering: Show/hide fields based on selected country
  - Placeholder text: Country-specific postal code format hints
  - Props: `initialAddress: Address | null`
  - Props: `onSave: (address: Address) => Promise<void>`
  - State: Loading, errors per field, country-specific field visibility
  - Behavior: Clear number field if country changes; "all or nothing" validation (all fields or null)
  - Accessibility: WCAG 2.2 AA

- [ ] T015 [P] [US1] Create phone-formatter utility in `apps/admin/src/lib/phone-formatter.ts`
  - `parseE164ToUI(e164: string)`: Extract country code + national number from E.164
    - Input: "+14155552671" → Output: { country: "US", number: "4155552671" }
  - `formatUIToE164(countryCode: string, nationalNumber: string)`: Combine to E.164
    - Input: country="US", number="4155552671" → Output: "+14155552671"
  - `normalizePhoneInput(input: string)`: Remove formatting characters
    - Input: "(415) 555-2671" → Output: "4155552671"
  - All functions use libphonenumber-js for validation
  - Export type: `PhoneUIState = { country: string; number: string }`

- [ ] T016 [P] [US1] Create address-normalizer utility in `apps/admin/src/lib/address-normalizer.ts`
  - `normalizeAddress(address: Address)`: Apply Unicode NFC, trim spaces, uppercase country/postal
  - `validateAddressFields(address: Address, country: string)`: Country-specific validation
    - Returns validation errors if required fields missing for that country
  - `formatAddressForAPI(formData: any)`: Prepare form data for API submission
    - Maps form fields to Address object structure

- [ ] T017 [P] [US1] Update profile page Server Component in `apps/admin/src/app/profile/page.tsx`
  - Fetch user profile server-side using `getProfileServerSide()`
  - Pass `initialUser` prop to ProfileContent Client Component
  - No loading spinner (data fetched before page renders)

- [ ] T018 [US1] Update ProfileContent Client Component in `apps/admin/src/app/profile/profile-content.tsx`
  - Accept `initialUser: UserProfileResponse` prop
  - Render PersonalSection with initialUser
  - Render AddressSection with initialUser.address
  - Handle onSave callbacks via Server Actions
  - Display success/error toast notifications
  - Clear success message after 3 seconds

- [ ] T019 [US1] Create/update Server Actions in `apps/admin/src/lib/server/profile-actions.ts`
  - `getProfileServerSide()`: Fetch GET /api/users/me (existing, ensure new fields included)
  - `updateProfileAction(formData: UpdateProfileInput)`: Fetch PATCH /api/users/me with validation
    - Validate input using schemas from @my-workspace/validation
    - Return validation errors if schema fails
    - Parse E.164 phone from formatted input (country + number)
    - Parse DOB from calendar picker to ISO 8601 format (YYYY-MM-DD)
    - Call API with normalized data
    - Handle errors: 400 (validation), 401 (auth), 500 (server)
    - Return updated user or errors

- [ ] T020 [US1] Create E2E test for complete profile form in `apps/admin-e2e/profile-form.spec.ts`
  - Scenario: User adds all new fields (gender, DOB, phone, address)
    - Navigate to /profile
    - Select gender: "Female"
    - Enter DOB: Click calendar picker, select March 15, 1995
    - Select phone country: "United States" (flag 🇺🇸) from dropdown
    - Enter phone: "415 555 2671"
    - Select address country: "United States"
    - Enter street: "123 Main St"
    - Enter city: "San Francisco"
    - Select state: "California"
    - Enter postal code: "94105"
    - Click "Save"
    - Assert: Success toast appears
    - Navigate away and back to /profile
    - Assert: All values still visible (gender=Female, DOB=03/15/1995, phone=+1 (415) 555-2671, address shown)
  - Scenario: User saves partial fields (only gender, no address)
    - Select gender: "Non-binary"
    - Leave DOB/phone/address empty
    - Click "Save"
    - Assert: Success, only gender saved
    - On refresh: Gender=Non-binary, other fields empty

- [ ] T021 [US1] Document component behavior in CLAUDE.md
  - Add learnings about E.164 phone formatting with libphonenumber-js
  - Add learnings about country-specific address validation
  - Add DOB leap year handling notes
  - Record any browser/framework quirks discovered

---

## Phase 4: User Story 2 - Update Existing Information (P2)

**Goal**: Enable users to modify previously saved personal information

**Acceptance Criteria** (from spec):

1. User can change gender, DOB, phone, or address individually
2. System updates only changed field while maintaining others
3. User can clear optional fields
4. Updated values persist

**Independent Test Criteria**:

- ✅ Form pre-fills with existing values
- ✅ Changing one field doesn't reset others
- ✅ Clearing a field (set to null) persists
- ✅ Partial updates work (update phone without changing DOB)
- ✅ E2E test verifies update workflow

### Tasks

- [ ] T022 [US2] Extend E2E test with update scenarios in `apps/admin-e2e/profile-form.spec.ts`
  - Scenario: User updates single field (change phone number)
    - Start with saved profile
    - Change phone: "415 555 9999"
    - Click "Save"
    - Assert: Phone updated, gender/DOB/address unchanged
  - Scenario: User clears optional field
    - Clear gender selection
    - Click "Save"
    - Assert: Gender now null, other fields preserved
  - Scenario: User updates address (move to different city)
    - Change city: "Oakland"
    - Change postal code: "94612"
    - Click "Save"
    - Assert: Only city and postal updated, street/state/country preserved

- [ ] T023 [P] [US2] Component test for partial update in `apps/admin-api-component-tests/src/tests/profile.component.spec.ts`
  - Setup: Create user with full profile (gender, DOB, phone, address)
  - Test: PATCH only phone → All other fields unchanged
  - Test: PATCH clear address (null) → Phone/gender/DOB still present
  - Test: PATCH multiple fields → All updated correctly

- [ ] T024 [US2] Test data-round-trip (post → get → post) in component test
  - Verify server doesn't corrupt or modify fields between requests

- [ ] T025 [US2] Update CLAUDE.md with update behavior notes

---

## Phase 5: User Story 3 - Validation Feedback (P3)

**Goal**: Provide clear, real-time validation feedback for invalid input

**Acceptance Criteria** (from spec):

1. Future dates show error "Date of birth cannot be in the future"
2. Age < 13 shows error "You must be at least 13 years old to use this platform"
3. Age > 120 shows error "Please enter a valid date of birth"
4. Invalid phone shows error "Please enter a valid phone number for [Country]"
5. Incomplete address shows error "Please complete all required address fields"
6. Fields with errors are highlighted
7. Form submission prevented on validation failure

**Independent Test Criteria**:

- ✅ Error messages appear for each invalid field
- ✅ Errors clear when field corrected
- ✅ Form submit button disabled when validation errors present
- ✅ E2E test verifies error display and form state

### Tasks

- [ ] T026 [P] [US3] Add real-time validation to PersonalSection in `apps/admin/src/components/profile/PersonalSection/index.tsx`
  - On blur: Validate each field independently using schemas
  - Display error message below field in red
  - Disable save button if any field has error
  - Clear error when field becomes valid again
  - Show field-specific errors: DOB (future, age < 13, age > 120), gender description (required if prefer-to-describe)

- [ ] T027 [P] [US3] Add real-time validation to AddressSection in `apps/admin/src/components/profile/AddressSection/index.tsx`
  - On blur: Validate postal code format for selected country
  - On change country: Re-validate postal code with new country rules
  - Display field-specific error if postal format invalid for country
  - "All or nothing" error: If some address fields provided, show error if required fields missing
  - Disable save button if validation fails

- [ ] T028 [P] [US3] Add validation to phone formatter in `apps/admin/src/lib/phone-formatter.ts`
  - `validatePhoneInput(countryCode: string, nationalNumber: string)`: Check libphonenumber-js
  - Return error message if invalid: "Please enter a valid phone number for [Country]"

- [ ] T029 [US3] Create E2E test for validation feedback in `apps/admin-e2e/profile-form.spec.ts`
  - Scenario: Invalid DOB - future date
    - Enter DOB: Month=01, Day=01, Year=2099
    - Tab out of year field
    - Assert: Error "Date of birth cannot be in the future" shown
    - Save button disabled
    - Change year to 1995
    - Assert: Error clears, save button enabled
  - Scenario: Invalid DOB - age < 13
    - Enter DOB: Month=12, Day=25, Year=2020 (age ~4)
    - Tab out
    - Assert: Error "You must be at least 13 years old" shown
  - Scenario: Invalid phone for country
    - Select country: "United States"
    - Enter phone: "123" (too few digits)
    - Tab out
    - Assert: Error "Please enter a valid phone number for United States" shown
  - Scenario: Incomplete address
    - Select country: "United States"
    - Enter street: "123 Main St"
    - Leave city blank
    - Tab out of city
    - Assert: Error "Please complete all required address fields for United States" shown

- [ ] T030 [US3] Component test for validation errors in API response in `apps/admin-api-component-tests/src/tests/profile.component.spec.ts`
  - PATCH with invalid DOB → 400 with error: `[{ field: "dateOfBirth", message: "..." }]`
  - PATCH with invalid phone → 400 with error: `[{ field: "phoneNumber", message: "..." }]`
  - PATCH with incomplete address → 400 with error: `[{ field: "address.city", message: "..." }]`

- [ ] T031 [US3] Update ProfileContent to display API errors in `apps/admin/src/app/profile/profile-content.tsx`
  - On updateProfileAction failure: Parse error response
  - Display field-level errors in form (highlight fields, show error messages)
  - Display generic error toast if non-validation error (401, 500)
  - Prevent save button from staying disabled if error resolves

- [ ] T032 [US3] Update CLAUDE.md with validation learnings

---

## Phase 6: Polish & Cross-Cutting Concerns

**Goal**: Final quality assurance, documentation, and minor refinements

### Tasks

- [ ] T033 Accessibility audit of PersonalSection and AddressSection
  - Keyboard navigation: Tab order, arrow keys, Enter to activate
  - Screen reader: Labels, error announcements, status updates
  - Color contrast: 4.5:1 for normal text, 3:1 for UI elements
  - Focus indicators: Visible :focus-visible styles
  - Run axe DevTools or similar

- [ ] T034 Mobile responsiveness verification
  - Profile form on small screens (320px, 375px, 768px)
  - Country dropdown: Full-screen on mobile, inline on desktop
  - DOB fields: Stack vertically on mobile, inline on desktop
  - Address fields: Full-width on mobile, 2-column on desktop
  - Phone input: Numeric keyboard on mobile

- [ ] T035 Performance optimization
  - Check bundle size: libphonenumber-js + date-fns + zod
  - Consider lazy loading phone formatter for code splitting
  - Verify form renders without blocking (no large re-renders)
  - Test on slow network (3G) via DevTools

- [ ] T036 Update API documentation
  - Update OpenAPI spec with phone/DOB/address fields
  - Example requests/responses in Scalar UI
  - Error response examples (validation, auth failures)

- [ ] T037 Update CLAUDE.md with final learnings
  - Test infrastructure (component tests in separate app)
  - Country-specific validation patterns
  - Unicode character handling in addresses
  - Phone number E.164 formatting patterns
  - DOB age calculation edge cases (leap years, timezone-less dates)

- [ ] T038 Verify all tests passing
  - Unit tests: `npx nx test admin libs validation`
  - Component tests: `npx nx test admin-api-component-tests`
  - E2E tests: `npx nx e2e admin-e2e`
  - Linting: `npx nx lint admin admin-api validation`
  - Types: `npx nx typecheck admin admin-api validation`

- [ ] T039 Final review and documentation
  - All files created match plan.md structure
  - No dead code or console errors
  - Component props interfaces complete
  - Error handling covers edge cases
  - Ready for feature review/demo

---

## Implementation Strategy

### MVP Scope (User Story 1)

To get the feature working end-to-end with minimal scope:

1. **Phase 1**: Create all 5 schema files (T001-T005) — BLOCKING for everything
2. **Phase 2**: Update backend endpoint (T007-T012) — BLOCKING for frontend
3. **Phase 3**: Build components & utilities (T013-T021) — Can be parallelized
4. **Test**: Run E2E test (T020) to verify complete flow

**Estimated effort**: ~5-7 days for experienced developer following TDD

### Post-MVP Enhancements (User Stories 2 & 3)

- Phase 4: Extends Phase 3 (no new components, just test coverage + update flow)
- Phase 5: Adds UI validation on top of API validation (already exists in Phase 2)

---

## Quality Gates

**Before marking complete:**

- [ ] All unit tests passing (Jest coverage > 80%)
- [ ] All component tests passing (testcontainers)
- [ ] All E2E tests passing (Playwright)
- [ ] Linting: `npx nx lint` zero errors
- [ ] TypeScript: `npx nx typecheck` zero errors
- [ ] No console warnings in dev mode
- [ ] Accessibility audit passing (axe DevTools)
- [ ] Mobile responsive verified (320px, 1920px)
- [ ] API error responses include field-specific messages
- [ ] CLAUDE.md updated with learnings

---

## Parallel Execution Examples

**Scenario 1: Two developers on MVP (US1)**

Developer A:

- T001-T005: Schemas (1 day)
- T013-T014: Components (3 days)

Developer B (starts after T007):

- T007-T012: Backend (3 days)

Developer A & B together:

- T015-T021: Utilities, server actions, E2E test (2 days)

**Scenario 2: One developer on MVP + US3**

Week 1:

- T001-T006: Schemas
- T007-T012: Backend

Week 2:

- T013-T021: US1 components & E2E
- T026-T032: US3 validation

---

## Dependency Summary

```
T001-T006 (Schemas) [CRITICAL PATH - blocks everything]
    ↓
T007-T012 (Backend) [CRITICAL PATH - blocks frontend]
    ↓
T013-T021 (US1 Components) [Can parallelize T013-T016]
    ├─ T022-T025 (US2 Tests)
    └─ T026-T032 (US3 Validation)
         ↓
T033-T039 (Polish & QA)
```

**Critical Path**: T001 → T006 → T007 → T012 → T020 (≈12 business days minimum)

---

## Files to Create/Modify

**New Files Created**:

- `libs/validation/src/lib/schemas/gender.schemas.ts`
- `libs/validation/src/lib/schemas/dob.schemas.ts`
- `libs/validation/src/lib/schemas/phone.schemas.ts`
- `libs/validation/src/lib/schemas/address.schemas.ts`
- `libs/validation/src/lib/schemas/profile.schemas.ts`
- `apps/admin/src/lib/phone-formatter.ts`
- `apps/admin/src/lib/address-normalizer.ts`
- `apps/admin/src/components/profile/PersonalSection/index.tsx`
- `apps/admin/src/components/profile/PersonalSection/PersonalSection.spec.tsx`
- `apps/admin/src/components/profile/AddressSection/index.tsx`
- `apps/admin/src/components/profile/AddressSection/AddressSection.spec.tsx`
- `apps/admin-api-component-tests/src/tests/profile.component.spec.ts`
- `apps/admin-e2e/profile-form.spec.ts`

**Files Modified**:

- `libs/validation/src/index.ts` (add exports)
- `apps/admin-api/src/features/user/entities/user.entity.ts` (extend fields)
- `apps/admin-api/src/features/user/dtos/user.dto.ts` (extend DTO)
- `apps/admin-api/src/features/user/routes/profile.routes.ts` (update endpoint)
- `apps/admin-api/src/features/user/persistence/user.repository.ts` (update schema & methods)
- `apps/admin/src/app/profile/page.tsx` (add server-side fetch)
- `apps/admin/src/app/profile/profile-content.tsx` (add components)
- `apps/admin/src/lib/server/profile-actions.ts` (add validation + error handling)
- `CLAUDE.md` (update with learnings)

---

## Next Steps

1. **Kickoff**: Review this tasks.md with team
2. **Start Phase 1**: Assign T001-T006 (schemas)
3. **Start Phase 2** (after T006): Assign T007-T012 (backend) in parallel with Phase 1 final review
4. **Start Phase 3** (after T012): Assign T013-T021 (components) - can parallelize T013-T016
5. **Execute E2E** (T020): Verify complete MVP flow
6. **Iterate**: Address any failing tests, fix bugs
7. **Expand to US2 & US3**: Add update & validation flows

---

## Metrics

- **Total Tasks**: 39
- **Phase 1 (Setup)**: 6 tasks
- **Phase 2 (Backend)**: 6 tasks
- **Phase 3 (US1)**: 9 tasks
- **Phase 4 (US2)**: 4 tasks
- **Phase 5 (US3)**: 7 tasks
- **Phase 6 (Polish)**: 7 tasks

**Parallel Opportunities**: 8 tasks can run in parallel (T013-T016, T022-T023, T026-T029)

**MVP Coverage**: Phases 1-3 (21 tasks) ≈ 80% of feature scope

**TDD Requirement**: All business logic (T001-T006, T007-T012, T015-T016, T026-T030) must have failing tests first, then implementation.
