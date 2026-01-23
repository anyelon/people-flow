# Feature Specification: Add Gender, Date of Birth, Address, and Phone Number to User Profile

**Feature Branch**: `002-profile-gender-dob`
**Created**: 2026-01-21
**Updated**: 2026-01-22
**Status**: Draft
**Input**: User description: "add gender and dob to user profile" + "add address" + "add phone number"

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Add Personal Information (Priority: P1)

A user wants to complete their profile by adding their gender, date of birth, phone number, and mailing address to personalize their experience, enable age-appropriate content, and facilitate communication or shipping if needed.

**Why this priority**: This is the core functionality - enabling users to add and save their personal information. Without this, the feature has no value.

**Independent Test**: Can be fully tested by navigating to the profile page, entering gender, date of birth, phone number, and complete address, saving the form, and verifying the data persists when the page is refreshed.

**Acceptance Scenarios**:

1. **Given** a user is on their profile page, **When** they select a gender option, enter a valid date of birth, select a country code with flag from the phone dropdown and enter a valid number, and fill in complete address fields (address1, city, state, zip, country), **Then** the system saves all values and displays a success confirmation
2. **Given** a user has saved their personal information including a phone number, **When** they navigate away and return to their profile page, **Then** the previously saved gender, date of birth, phone number (with auto-selected country code in dropdown), and address are displayed
3. **Given** a user is editing their profile, **When** they fill in only some fields (e.g., gender but not date of birth, or phone number but not address), **Then** the system saves the provided fields independently (all fields are optional)
4. **Given** a user is entering an address, **When** they fill in address1 but leave city empty, **Then** the system displays a validation error indicating required address fields must be completed together
5. **Given** a user opens the phone number country code dropdown, **When** they browse the list, **Then** they see country names with flag icons and country calling codes (e.g., "🇺🇸 United States +1")

---

### User Story 2 - Update Existing Information (Priority: P2)

A user wants to update their previously saved gender, date of birth, phone number, or address because their information changed (e.g., they moved, changed phone number) or they entered it incorrectly.

**Why this priority**: After users can add data (P1), they need to be able to update it. This is essential for data accuracy but depends on P1 being functional.

**Independent Test**: Can be tested by first creating a profile with gender, date of birth, phone number, and address, then editing those values, saving, and verifying the updated values persist.

**Acceptance Scenarios**:

1. **Given** a user has existing personal information in their profile, **When** they change the gender selection and click save, **Then** the system updates the gender value and displays the new selection
2. **Given** a user has an existing date of birth, **When** they change it to a different valid date and save, **Then** the system updates the date of birth and displays the new date
3. **Given** a user has an existing phone number, **When** they change it to a different valid phone number and save, **Then** the system updates the phone number and displays the new number
4. **Given** a user has a complete address saved, **When** they update the city and zip code and save, **Then** the system updates those address fields while maintaining other address fields
5. **Given** a user has personal information set, **When** they clear any optional fields (gender, date of birth, phone number, or entire address) and save, **Then** the system removes the cleared values from their profile

---

### User Story 3 - Validation Feedback (Priority: P3)

A user receives clear feedback when they enter invalid date of birth, phone number, or incomplete address information so they can correct it before saving.

**Why this priority**: Validation improves data quality and user experience, but the feature can function without real-time validation if server-side validation exists. This enhances P1 and P2 but isn't strictly required for MVP.

**Independent Test**: Can be tested by attempting to enter various invalid dates (future dates, unrealistic ages, invalid formats), invalid phone numbers, and incomplete addresses, and verifying appropriate error messages appear.

**Acceptance Scenarios**:

1. **Given** a user is entering a date of birth, **When** they select a future date, **Then** the system displays an error message "Date of birth cannot be in the future"
2. **Given** a user is entering a date of birth, **When** they enter a date that would make them under 13 years old, **Then** the system displays an error message "You must be at least 13 years old to use this platform"
3. **Given** a user is entering a date of birth, **When** they enter a date that would make them over 120 years old, **Then** the system displays an error message "Please enter a valid date of birth"
4. **Given** a user is entering a phone number, **When** they select a country code from the dropdown and enter an invalid national number for that country (e.g., letters, too few digits, invalid format), **Then** the system displays an error message "Please enter a valid phone number for [Country]"
5. **Given** a user is entering an address, **When** they fill in address1 but leave city or country empty, **Then** the system displays an error message "Please complete all required address fields (address1, city, state, zip, country)"
6. **Given** a user is entering a zip code, **When** they enter an invalid format for the selected country, **Then** the system displays an error message "Please enter a valid zip code for [Country]"
7. **Given** a user has entered invalid data, **When** they try to save the form, **Then** the system prevents submission and highlights the fields with errors

---

### Edge Cases

**Date of Birth:**

- What happens when a user enters February 29 for a non-leap year?
- How does the system handle users exactly 13 years old (to the day)?
- What happens if a user's browser locale uses a different date format (DD/MM/YYYY vs MM/DD/YYYY)?
- How does the system handle partial date entry (e.g., only year and month)?

**Phone Number:**

- How does the system handle international phone numbers with country codes? → Stored in E.164 format with country code prefix
- What happens when a user enters a phone number with various formatting (spaces, dashes, parentheses)? → Normalized by removing formatting before validation
- How does the system handle phone extensions or special numbers (toll-free, premium)? → Out of scope for MVP
- What happens when a user tries to enter a landline vs mobile number? → Both accepted if valid for selected country
- How does the system validate phone numbers for different countries with varying digit counts? → libphonenumber-js validates based on country rules
- What happens when user loads a saved phone number? → System parses E.164 format to extract country code and national number, auto-selects country in dropdown
- How does the system handle country code changes after entering a number? → Clears number field and re-validates if user changes country
- What country is selected by default in the dropdown? → No default country selected; user must manually select their country from the dropdown
- What happens if a user enters a phone extension like "415-555-2671 x123"? → System rejects the entire entry and displays an error; extensions are not supported

**Address:**

- How does the system handle countries that don't use states/provinces (e.g., Singapore)?
- What happens when a user enters a zip code format that's valid in one country but not another?
- How does the system handle addresses with special characters or non-Latin scripts (e.g., Chinese, Arabic)?
- What happens when a user enters address1 but tries to clear it later while keeping the rest of the address?
- How does the system handle PO Box addresses vs street addresses?
- What happens when a user selects a country that requires zip code but leaves it empty?

**General:**

- What happens when a user tries to update their profile while offline? → System displays an error message and prevents form submission; no data is persisted to the database
- How does the system handle very old accounts that don't have these fields yet? → New fields default to null/empty; existing data is not affected (backward compatibility)
- What happens when a user partially fills an address (e.g., only address1 and city but no country)? → System displays validation error; address is "all or nothing" (complete or absent)

## Clarifications

### Session 2026-01-22 (Specification Analysis Resolutions)

**User Clarifications Applied** (from /speckit.analyze findings):

1. **Date of Birth UI (A2 - RESOLVED)**:
   - Clarification: "1 calendar picker"
   - Applied: Updated DOB input from "three separate fields (month/day/year)" to "calendar date picker component"
   - Rationale: Single intuitive visual interface for date selection
   - Updated: spec.md (FR-002), research.md (Decision & Alternatives), quickstart.md, tasks.md (T013, T020)

2. **Phone Number Country Selection (A1 - RESOLVED)**:
   - Clarification: "phone number will be selected by the user manually with a dropdown to select the code"
   - Applied: Explicit manual country selection with no automatic detection from IP/locale
   - Updated: spec.md (line 83-85 edge case), research.md (line 37, country rules support)
   - Impact: Country dropdown has no default selection; user must manually select their country

3. **Phone Extensions (A3 - RESOLVED)**:
   - Clarification: "no extensions"
   - Applied: Added explicit rejection requirement (FR-012a)
   - Impact: System rejects any input containing extensions (e.g., "415-555-2671 x123")

4. **Offline Error Handling (A4 - RESOLVED)**:
   - Clarification: "show error do not update"
   - Applied: Added edge case answer - System displays error and prevents form submission; no data persisted
   - Updated: spec.md (General edge cases section)

5. **Validation Testing (A6 - RESOLVED)**:
   - Clarification: "will be validated with e2e and component tests"
   - Applied: Performance validation uses existing test infrastructure (no separate performance task)
   - Impact: No new T039+ task needed; validation covered by E2E and component tests

6. **Task Notes (A5 - RESOLVED)**:
   - Clarification: "recommended"
   - Applied: Kept T025 notes as-is

### Session 2026-01-22

**Phone Number Storage Format Investigation:**

After researching industry best practices for phone number storage in 2026, the following approach was selected:

- **Storage**: Single string in E.164 format (e.g., +14155552671)
  - Rationale: Industry standard, simplifies validation, universally recognized
  - Max length: VARCHAR(15) as E.164 allows maximum 15 digits
  - Advantages: Consistency, simplified logic, no redundant data, compatible with external APIs

- **UI Pattern**: Country code dropdown with flags + national number input
  - Rationale: Best UX for international users, visual flag identification
  - On load: Parse E.164 to populate dropdown and field
  - On save: Combine country code + national number → validate → store as E.164

- **Validation**: libphonenumber-js library (Google's standard)
  - Rationale: Comprehensive validation rules for all countries
  - Handles varying digit counts, formats, and country-specific rules

- **Alternative Considered**: Separate country code + national number fields
  - Rejected due to: More complex logic, potential redundancy, maintenance overhead
  - E.164 single string is current best practice (2025-2026)

**Sources:**

- [Best way to store phone numbers in your app](https://dev.to/jkprod/best-way-to-store-phone-numbers-in-your-app-1j1o)
- [Storing phone number](https://dev.to/franzwong/storing-phone-number-1n9i)
- [What is the best way to store phone numbers in a database](https://www.bigdatacloud.com/blog/what-is-the-best-way-to-store-phone-numbers-in-a-database-to-avoid-duplication)
- [E.164 Phone Number Format: Complete Validation & Conversion Guide (2025)](https://www.sent.dm/resources/e164-phone-format)

### Session 2026-01-21

- Q: How should sensitive personal information (DOB, address) be protected in storage and transit? → A: No special protection beyond standard application security (treat same as firstName/lastName)

## Requirements _(mandatory)_

### Functional Requirements

**Gender:**

- **FR-001**: System MUST allow users to optionally select their gender from a predefined set of inclusive options

**Date of Birth:**

- **FR-002**: System MUST allow users to optionally enter their date of birth using a calendar date picker component (single UI element, not separate month/day/year inputs)
- **FR-003**: System MUST validate that date of birth is not in the future
- **FR-004**: System MUST validate that date of birth represents an age between 13 and 120 years
- **FR-005**: System MUST handle leap year dates (February 29) correctly in validation

**Phone Number:**

- **FR-006**: System MUST allow users to optionally enter their phone number by manually selecting a country code from a dropdown (with flag icons) and entering a number in the national format
- **FR-007**: System MUST store phone numbers in E.164 format (e.g., +14155552671) as a single string for consistency and international compatibility
- **FR-008**: System MUST validate phone number format using libphonenumber-js library and reject invalid formats based on the selected country
- **FR-009**: System MUST support international phone numbers from all countries with proper country code selection
- **FR-010**: System MUST auto-populate the country code dropdown and number field when loading a saved phone number by parsing the stored E.164 format
- **FR-011**: System MUST display country flags in the country code dropdown for visual identification
- **FR-012**: System MUST normalize phone number input by removing formatting characters (spaces, dashes, parentheses) before validation and storage
- **FR-012a**: System MUST reject phone numbers that include extensions (e.g., x123) or special routing codes

**Address:**

- **FR-013**: System MUST allow users to optionally enter their mailing address with structured fields
- **FR-014**: System MUST provide address fields for: address1 (street address), address2 (optional - apartment/suite), city, state, zip code, and country
- **FR-015**: System MUST enforce that if any address field is provided, then address1, city, zip, and country are required
- **FR-016**: System MUST allow state to be optional for countries that don't use state divisions
- **FR-017**: System MUST validate zip code format based on the selected country
- **FR-018**: System MUST provide a country selection dropdown with searchable list of countries
- **FR-019**: System MUST support international addresses with Unicode characters (for non-Latin scripts)

**Data Persistence:**

- **FR-020**: System MUST persist gender, date of birth, phone number, and address values when the user saves their profile
- **FR-021**: System MUST retrieve and display saved gender, date of birth, phone number, and address values when the user views their profile
- **FR-022**: System MUST allow users to update previously saved gender, date of birth, phone number, and address values
- **FR-023**: System MUST allow users to clear/remove their gender, date of birth, phone number, or entire address independently (all are optional)

**Validation & Error Handling:**

- **FR-024**: System MUST display clear validation error messages when date of birth or phone number fails validation rules
- **FR-025**: System MUST display clear validation error messages when address is incomplete or invalid
- **FR-026**: System MUST prevent form submission when validation fails for any field
- **FR-027**: System MUST highlight specific fields with errors to guide user corrections

**Data Integrity:**

- **FR-028**: System MUST maintain existing user profile data when adding these new fields (backward compatibility)

### Key Entities

- **User Profile**: Represents a user's profile information
  - Existing attributes: firstName, lastName, email
  - New optional attributes:
    - gender (optional string)
    - dateOfBirth (optional date)
    - phoneNumber (optional string)
    - address (optional structured object)
  - Gender values: "Male", "Female", "Non-binary", "Prefer not to say", "Prefer to self-describe" (with optional free text)
  - Date of birth stored as ISO 8601 date format (YYYY-MM-DD)
  - Phone number stored as single string in E.164 format (e.g., +14155552671)
    - E.164 is the international standard: + followed by country code and national number (max 15 digits)
    - Frontend parses E.164 to populate country dropdown and number field
    - User input via country code dropdown (with flag) + national number field
    - Validated using libphonenumber-js before storage
  - All new fields are nullable/optional

- **Address**: Represents a user's mailing address (optional, but if provided, certain fields are required)
  - address1 (required if address provided): Street address, building number
  - address2 (optional): Apartment, suite, unit number, floor
  - city (required if address provided): City or locality name
  - state (conditionally required): State, province, or region - required for countries that use state divisions
  - zip (required if address provided): Postal code, ZIP code, or postcode
  - country (required if address provided): Country name or ISO country code
  - All fields stored as Unicode strings to support international characters
  - Address is either complete (all required fields) or entirely absent (null)

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Users can successfully add and save their complete personal information (gender, date of birth, phone number, and full address) in under 60 seconds
- **SC-002**: 100% of date of birth validations correctly reject future dates and ages outside the 13-120 year range
- **SC-003**: 100% of phone number validations correctly reject invalid formats and accept valid international numbers based on libphonenumber-js validation rules
- **SC-003a**: Phone number UI correctly displays country code dropdown with flags and auto-populates from stored E.164 format with 100% accuracy
- **SC-004**: 100% of address validations correctly enforce required fields when any address information is provided
- **SC-005**: Profile data updates persist correctly with 99.9% reliability (data saved matches data retrieved)
- **SC-006**: Users receive validation feedback within 1 second of entering invalid date of birth, phone number, or incomplete address
- **SC-007**: System successfully handles international addresses with non-Latin characters (Chinese, Arabic, Cyrillic, etc.) with 100% data integrity
- **SC-008**: Existing user profiles continue to function normally with the new optional fields (no data loss or corruption)

## Assumptions _(optional)_

**General:**

- All new fields (gender, date of birth, phone number, address) are optional - users are not required to provide this information
- The system already has a working profile page with edit functionality that can be extended
- Users can modify these fields as many times as they want (no "set once" restriction)
- The feature applies to all existing and new user accounts
- Data is stored but not necessarily displayed to other users (privacy consideration)
- Personal information (gender, date of birth, phone number, address) uses standard application security without special encryption or audit logging (same protection level as firstName/lastName)

**Gender:**

- Gender options follow inclusive best practices with options for non-binary identities and self-description

**Date of Birth:**

- The platform has a minimum age requirement of 13 years (common for US-based platforms under COPPA regulations)
- Maximum age of 120 years is used as a reasonable upper bound for data validation
- No age verification process is required - users self-report their date of birth

**Phone Number:**

- Phone number is for contact purposes, not for identity verification or two-factor authentication
- No phone number verification via SMS or call is required - users self-report their phone number
- System supports international phone numbers from all countries
- **Storage format**: Single string in E.164 format (e.g., +14155552671) as per industry best practice
- **Validation**: Uses libphonenumber-js library to validate format based on selected country
- **UI implementation**: Country code dropdown with flag icons + national number input field
- **Display logic**: Parses stored E.164 format to auto-populate country dropdown and number field
- Users can enter numbers with common formatting (spaces, dashes, parentheses) which are normalized before validation

**Address:**

- Address is for mailing/communication purposes, not for identity verification
- No address verification against postal service databases (e.g., USPS, Royal Mail) is required
- System supports international addresses from all countries
- State/province is optional for countries without state-level divisions (e.g., Singapore, Monaco)
- Postal code format validation is based on common patterns for each country, not exhaustive validation
- Users may have non-standard addresses (P.O. Boxes, military addresses, etc.) that follow country-specific rules
- Address data is stored as Unicode to support international character sets
- If address is provided, it must be complete (required fields filled), not partial

## Dependencies _(optional)_

- Existing user profile functionality must be operational
- User authentication system must be in place to identify which user's profile to update
- Database schema must support adding new optional fields to existing user records
- **libphonenumber-js** library for phone number validation and parsing
- Country flag icon library or component for country code dropdown (e.g., react-phone-number-input, country-flag-icons)

## Technical Implementation Notes _(optional)_

### Phone Number Implementation

**Recommended Library**: `react-phone-number-input` or `libphonenumber-js`

**Database Schema**:

```typescript
{
  phoneNumber: string | null,  // E.164 format: "+14155552671", max 15 chars
}
```

**Frontend Flow**:

1. **Input**: User selects country from dropdown (with flag), enters national number
2. **Validation**: Combine country code + number, validate with libphonenumber-js
3. **Save**: Store validated E.164 string in database
4. **Load**: Parse E.164 string to extract country and number, populate UI fields

**Validation Example**:

```typescript
import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';

// Validate
if (isValidPhoneNumber(phoneNumber, countryCode)) {
  const parsed = parsePhoneNumber(phoneNumber, countryCode);
  const e164 = parsed.format('E.164'); // "+14155552671"
  // Store e164 in database
}

// Parse on load
const parsed = parsePhoneNumber(storedE164);
const countryCode = parsed.country; // "US"
const nationalNumber = parsed.nationalNumber; // "4155552671"
```

**UI Component Libraries**:

- **react-phone-number-input**: Complete solution with country dropdown and flags
- **libphonenumber-js**: Core validation/parsing (if building custom UI)
- **country-flag-icons**: SVG flag icons for dropdown

### Address Implementation

**Database Schema**:

```typescript
{
  address: {
    address1: string,
    address2?: string,
    city: string,
    state?: string,
    zip: string,
    country: string,  // ISO 3166-1 alpha-2 code ("US", "GB", etc.)
  } | null
}
```

### Date of Birth Implementation

**Database Schema**:

```typescript
{
  dateOfBirth: string | null,  // ISO 8601: "YYYY-MM-DD"
}
```

**Validation**:

- Use `date-fns` or native `Date` API for age calculations
- Check: age >= 13 and age <= 120 years
- Handle leap years correctly (February 29)

## Out of Scope _(optional)_

**Date of Birth:**

- Age verification using external services or document upload
- Using date of birth for automatic content filtering or age-gating features (this is just data collection)
- Birthday reminders or notifications
- Displaying user's age publicly or on their profile
- Timezone handling for birthday calculations (date only, no time component)

**Gender:**

- Using gender for content personalization or filtering
- Pronoun selection (separate from gender identity)

**Phone Number:**

- Phone number verification via SMS or automated calls
- Two-factor authentication using phone numbers
- Phone number-based account recovery
- SMS notifications or marketing messages
- Call functionality or VoIP integration
- Multiple phone numbers per user (home, work, mobile)
- Phone number history tracking
- Detecting duplicate phone numbers across accounts
- Phone number extensions (e.g., x123) or special routing codes
- Automatic country detection based on IP address (use manual selection instead)
- Phone number type detection (mobile vs landline vs VoIP)

**Address:**

- Address verification/validation against postal service databases (USPS, Royal Mail, etc.)
- Geocoding or converting addresses to coordinates
- Address autocomplete using third-party services (Google Places, etc.)
- Shipping cost calculations or delivery estimates
- Multiple addresses per user (home, work, billing, shipping)
- Address history tracking or previous addresses
- Tax calculations based on address location
- Automatic timezone detection from address
- Integration with shipping carriers or logistics providers

**General:**

- Importing personal information from external identity providers (Google, Facebook, etc.)
- Sharing personal information with third parties
- Using personal information for marketing or analytics purposes
- Publicly displaying any of this information on user profiles visible to others
