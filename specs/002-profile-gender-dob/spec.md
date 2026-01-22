# Feature Specification: Add Gender, Date of Birth, and Address to User Profile

**Feature Branch**: `002-profile-gender-dob`
**Created**: 2026-01-21
**Updated**: 2026-01-21
**Status**: Draft
**Input**: User description: "add gender and dob to user profile" + "add address"

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Add Personal Information (Priority: P1)

A user wants to complete their profile by adding their gender, date of birth, and mailing address to personalize their experience, enable age-appropriate content, and facilitate communication or shipping if needed.

**Why this priority**: This is the core functionality - enabling users to add and save their personal information. Without this, the feature has no value.

**Independent Test**: Can be fully tested by navigating to the profile page, entering gender, date of birth, and complete address, saving the form, and verifying the data persists when the page is refreshed.

**Acceptance Scenarios**:

1. **Given** a user is on their profile page, **When** they select a gender option, enter a valid date of birth, and fill in complete address fields (street, city, state, postal code, country), **Then** the system saves all values and displays a success confirmation
2. **Given** a user has saved their personal information, **When** they navigate away and return to their profile page, **Then** the previously saved gender, date of birth, and address are displayed
3. **Given** a user is editing their profile, **When** they fill in only some fields (e.g., gender but not date of birth, or date of birth but not address), **Then** the system saves the provided fields independently (all fields are optional)
4. **Given** a user is entering an address, **When** they fill in address line 1 but leave city empty, **Then** the system displays a validation error indicating required address fields must be completed together

---

### User Story 2 - Update Existing Information (Priority: P2)

A user wants to update their previously saved gender, date of birth, or address because their information changed (e.g., they moved) or they entered it incorrectly.

**Why this priority**: After users can add data (P1), they need to be able to update it. This is essential for data accuracy but depends on P1 being functional.

**Independent Test**: Can be tested by first creating a profile with gender, date of birth, and address, then editing those values, saving, and verifying the updated values persist.

**Acceptance Scenarios**:

1. **Given** a user has existing personal information in their profile, **When** they change the gender selection and click save, **Then** the system updates the gender value and displays the new selection
2. **Given** a user has an existing date of birth, **When** they change it to a different valid date and save, **Then** the system updates the date of birth and displays the new date
3. **Given** a user has a complete address saved, **When** they update the city and postal code and save, **Then** the system updates those address fields while maintaining other address fields
4. **Given** a user has personal information set, **When** they clear any optional fields (gender, date of birth, or entire address) and save, **Then** the system removes the cleared values from their profile

---

### User Story 3 - Validation Feedback (Priority: P3)

A user receives clear feedback when they enter invalid date of birth or incomplete address information so they can correct it before saving.

**Why this priority**: Validation improves data quality and user experience, but the feature can function without real-time validation if server-side validation exists. This enhances P1 and P2 but isn't strictly required for MVP.

**Independent Test**: Can be tested by attempting to enter various invalid dates (future dates, unrealistic ages, invalid formats) and incomplete addresses, and verifying appropriate error messages appear.

**Acceptance Scenarios**:

1. **Given** a user is entering a date of birth, **When** they select a future date, **Then** the system displays an error message "Date of birth cannot be in the future"
2. **Given** a user is entering a date of birth, **When** they enter a date that would make them under 13 years old, **Then** the system displays an error message "You must be at least 13 years old to use this platform"
3. **Given** a user is entering a date of birth, **When** they enter a date that would make them over 120 years old, **Then** the system displays an error message "Please enter a valid date of birth"
4. **Given** a user is entering an address, **When** they fill in street address but leave city or country empty, **Then** the system displays an error message "Please complete all required address fields (street, city, state, postal code, country)"
5. **Given** a user is entering a postal code, **When** they enter an invalid format for the selected country, **Then** the system displays an error message "Please enter a valid postal code for [Country]"
6. **Given** a user has entered invalid data, **When** they try to save the form, **Then** the system prevents submission and highlights the fields with errors

---

### Edge Cases

**Date of Birth:**

- What happens when a user enters February 29 for a non-leap year?
- How does the system handle users exactly 13 years old (to the day)?
- What happens if a user's browser locale uses a different date format (DD/MM/YYYY vs MM/DD/YYYY)?
- How does the system handle partial date entry (e.g., only year and month)?

**Address:**

- How does the system handle countries that don't use states/provinces (e.g., Singapore)?
- What happens when a user enters a postal code format that's valid in one country but not another?
- How does the system handle addresses with special characters or non-Latin scripts (e.g., Chinese, Arabic)?
- What happens when a user enters Address Line 1 but tries to clear it later while keeping the rest of the address?
- How does the system handle PO Box addresses vs street addresses?
- What happens when a user selects a country that requires postal code but leaves it empty?

**General:**

- What happens when a user tries to update their profile while offline?
- How does the system handle very old accounts that don't have these fields yet?
- What happens when a user partially fills an address (e.g., only street and city but no country)?

## Clarifications

### Session 2026-01-21

- Q: How should sensitive personal information (DOB, address) be protected in storage and transit? → A: No special protection beyond standard application security (treat same as firstName/lastName)

## Requirements _(mandatory)_

### Functional Requirements

**Gender:**

- **FR-001**: System MUST allow users to optionally select their gender from a predefined set of inclusive options

**Date of Birth:**

- **FR-002**: System MUST allow users to optionally enter their date of birth using a date picker interface
- **FR-003**: System MUST validate that date of birth is not in the future
- **FR-004**: System MUST validate that date of birth represents an age between 13 and 120 years
- **FR-005**: System MUST handle leap year dates (February 29) correctly in validation

**Address:**

- **FR-006**: System MUST allow users to optionally enter their mailing address with structured fields
- **FR-007**: System MUST provide address fields for: street address line 1, street address line 2 (optional), city, state/province, postal/ZIP code, and country
- **FR-008**: System MUST enforce that if any address field is provided, then street address line 1, city, postal code, and country are required
- **FR-009**: System MUST allow state/province to be optional for countries that don't use state/province divisions
- **FR-010**: System MUST validate postal code format based on the selected country
- **FR-011**: System MUST provide a country selection dropdown with searchable list of countries
- **FR-012**: System MUST support international addresses with Unicode characters (for non-Latin scripts)

**Data Persistence:**

- **FR-013**: System MUST persist gender, date of birth, and address values when the user saves their profile
- **FR-014**: System MUST retrieve and display saved gender, date of birth, and address values when the user views their profile
- **FR-015**: System MUST allow users to update previously saved gender, date of birth, and address values
- **FR-016**: System MUST allow users to clear/remove their gender, date of birth, or entire address independently (all are optional)

**Validation & Error Handling:**

- **FR-017**: System MUST display clear validation error messages when date of birth fails validation rules
- **FR-018**: System MUST display clear validation error messages when address is incomplete or invalid
- **FR-019**: System MUST prevent form submission when validation fails for any field
- **FR-020**: System MUST highlight specific fields with errors to guide user corrections

**Data Integrity:**

- **FR-021**: System MUST maintain existing user profile data when adding these new fields (backward compatibility)

### Key Entities

- **User Profile**: Represents a user's profile information
  - Existing attributes: firstName, lastName, email
  - New optional attributes:
    - gender (optional string)
    - dateOfBirth (optional date)
    - address (optional structured object)
  - Gender values: "Male", "Female", "Non-binary", "Prefer not to say", "Prefer to self-describe" (with optional free text)
  - Date of birth stored as ISO 8601 date format (YYYY-MM-DD)
  - All new fields are nullable/optional

- **Address**: Represents a user's mailing address (optional, but if provided, certain fields are required)
  - addressLine1 (required if address provided): Street address, building number
  - addressLine2 (optional): Apartment, suite, unit number, floor
  - city (required if address provided): City or locality name
  - state (conditionally required): State, province, or region - required for countries that use state divisions
  - postalCode (required if address provided): Postal code, ZIP code, or postcode
  - country (required if address provided): Country name or ISO country code
  - All fields stored as Unicode strings to support international characters
  - Address is either complete (all required fields) or entirely absent (null)

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Users can successfully add and save their complete personal information (gender, date of birth, and full address) in under 60 seconds
- **SC-002**: 100% of date of birth validations correctly reject future dates and ages outside the 13-120 year range
- **SC-003**: 100% of address validations correctly enforce required fields when any address information is provided
- **SC-004**: Profile data updates persist correctly with 99.9% reliability (data saved matches data retrieved)
- **SC-005**: Users receive validation feedback within 1 second of entering invalid date of birth or incomplete address
- **SC-006**: System successfully handles international addresses with non-Latin characters (Chinese, Arabic, Cyrillic, etc.) with 100% data integrity
- **SC-007**: Existing user profiles continue to function normally with the new optional fields (no data loss or corruption)

## Assumptions _(optional)_

**General:**

- All new fields (gender, date of birth, address) are optional - users are not required to provide this information
- The system already has a working profile page with edit functionality that can be extended
- Users can modify these fields as many times as they want (no "set once" restriction)
- The feature applies to all existing and new user accounts
- Data is stored but not necessarily displayed to other users (privacy consideration)
- Personal information (gender, date of birth, address) uses standard application security without special encryption or audit logging (same protection level as firstName/lastName)

**Gender:**

- Gender options follow inclusive best practices with options for non-binary identities and self-description

**Date of Birth:**

- The platform has a minimum age requirement of 13 years (common for US-based platforms under COPPA regulations)
- Maximum age of 120 years is used as a reasonable upper bound for data validation
- No age verification process is required - users self-report their date of birth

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
