# Implementation Plan: Add Gender, Date of Birth, Address, and Phone Number to User Profile

**Branch**: `002-profile-gender-dob` | **Date**: 2026-01-22 | **Spec**: `/specs/002-profile-gender-dob/spec.md`
**Input**: Feature specification from `/specs/002-profile-gender-dob/spec.md`

**Status**: Phase 1 (Design & Contracts) Complete | Phase 0 (Research) Complete

## Summary

Extend user profile with optional personal information fields: gender (inclusive options), date of birth (age 13-120 validation), international phone numbers (E.164 format with libphonenumber-js), and complete mailing addresses. UI uses country code dropdown with flags for phone numbers, date picker for DOB, and structured address fields with country-based validation. All fields optional individually but address requires all components if any provided. P1 priority focuses on add/save functionality, P2 on updates, P3 on validation feedback.

## Technical Context

**Language/Version**: TypeScript 5.9, React 19, Next.js 16
**Primary Dependencies**:

- **Frontend**: React 19, shadcn/ui, Tailwind CSS 3, libphonenumber-js, date-fns, zod
- **Backend**: Fastify, MongoDB native driver, Firebase Admin SDK
- **Phone UI**: react-phone-number-input or custom with libphonenumber-js + country-flag-icons
- **Validation**: libphonenumber-js (phone), zod (gender/dob/address), date-fns (DOB calculations)

**Storage**: MongoDB document updates on existing User collection:

- New optional fields: `gender`, `dateOfBirth`, `phoneNumber`, `address`
- Address is nested object: `{ address1, address2, city, state, zip, country }`
- Phone stored as E.164 string, DOB as ISO 8601 date string

**Testing**:

- Unit: Jest with React Testing Library (validation, date calculations, E.164 parsing)
- Component: testcontainers (MongoDB, Firebase Emulator) for API integration
- E2E: Playwright (profile form interactions, data persistence, validation errors)
- TDD mandatory: All business logic driven by failing tests first

**Target Platform**: Web (Next.js 16 admin app at localhost:3002)
**Project Type**: Web monorepo (Nx + Next.js)
**Performance Goals**: Form submission <500ms, validation feedback <1s (from spec SC-006)
**Constraints**: Backward compatibility with existing user profiles, support for all international locales/character sets
**Scale/Scope**: Extends existing profile page in admin app, ~5-6 new form sections/components

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

**Constitution 1.1.0 Principles Review**:

- ✅ **Monorepo Organization**: Code extends existing admin app (apps/admin), no new apps needed. Validation schemas go in shared libs/validation library (NON-NEGOTIABLE per CLAUDE.md)
- ✅ **Type Safety First**: TypeScript strict mode enforced. All new types explicitly defined (no `any`). Zod schemas for validation with type inference.
- ✅ **TDD Mandatory**: Feature must be driven by tests. Red-Green-Refactor cycle required for all business logic (phone parsing, DOB validation, address validation).
- ✅ **Component Architecture**: Existing ProfileContent and PersonalSection components (Server Components). New phone/DOB/address inputs are UI-only extensions. Business logic (validation, formatting) extracted to `lib/`.
- ✅ **Styling**: Tailwind CSS + shadcn/ui components. No custom CSS files.
- ✅ **Nx Tasks**: All testing, linting via Nx commands. Affected checks pre-push.
- ✅ **Clean Architecture**: Validation logic (phone E.164 parsing, DOB age calculation) in domain layer. API endpoints handle persistence.
- ✅ **Functional Programming**: Immutable data structures. Pure functions for transformations (E.164 parsing, age calculation, address normalization).
- ✅ **lib/ Organization**: Business logic in `libs/validation` (shared schemas) + app-specific utils (`apps/admin/src/lib/phone-formatter.ts`, etc.). No React dependencies in lib.

**No Violations**: Feature aligns with all constitution principles. No complexity trade-offs required.

## Project Structure

### Documentation (this feature)

```text
specs/002-profile-gender-dob/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
│   ├── user-update-schema.json
│   ├── phone-validation-schema.json
│   └── address-validation-schema.json
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (Monorepo - Nx Next.js)

**Shared Validation Library** (extends existing):

```text
libs/validation/src/lib/schemas/
├── profile.schemas.ts   # NEW: gender, dob, phone, address schemas
└── [existing schemas]

libs/validation/src/lib/validators/
├── phone-validator.ts   # NEW: E.164 parsing, libphonenumber-js wrapper
├── dob-validator.ts     # NEW: age calculation, leap year handling
└── address-validator.ts # NEW: required field checking, country-based validation
```

**Backend (admin-api)** - Fastify REST API:

```text
apps/admin-api/src/
├── features/user/
│   ├── dtos/
│   │   └── user-profile.dto.ts (extends with new fields)
│   ├── routes/
│   │   └── profile.routes.ts (existing, add phone/dob/address fields)
│   └── entities/
│       └── user.entity.ts (add new optional fields)
└── [existing structure]
```

**Frontend (admin)** - Next.js Server/Client Components:

```text
apps/admin/src/
├── app/profile/
│   ├── page.tsx (Server Component, fetch user data)
│   ├── profile-content.tsx (Client Component wrapper)
│   └── components/
│       ├── PersonalSection/
│       │   └── index.tsx (EXTEND: add phone/dob/gender)
│       └── AddressSection/ (NEW)
│
├── lib/
│   ├── phone-formatter.ts (NEW: E.164 ↔ UI format conversion)
│   └── address-normalizer.ts (NEW: address field validation & normalization)
│
└── [existing structure]
```

**Test Organization**:

- **Unit Tests**: Co-located with source code as `.spec.ts` files (business logic, validators, formatters)
- **Component Tests**: In separate dedicated app `apps/admin-api-component-tests` (infrastructure integration with MongoDB + Firebase Emulator)
- **E2E Tests**: In separate dedicated app `apps/admin-e2e` (complete user workflows through UI)

This layered approach (per constitution principle III) isolates concerns: unit tests validate business logic, component tests validate infrastructure integration, and E2E tests validate user flows.

**Tests** (co-located `.spec.ts` files next to source):

```text
apps/admin/src/components/profile/PersonalSection/
└── PersonalSection.spec.tsx (EXTEND with phone/dob/gender)

apps/admin/src/components/profile/AddressSection/
└── AddressSection.spec.tsx (NEW: address-specific component tests)

apps/admin/src/lib/
├── phone-formatter.spec.ts (NEW: E.164 parsing/formatting)
└── address-normalizer.spec.ts (NEW: address validation/normalization)

libs/validation/src/lib/schemas/
├── gender.schemas.spec.ts (NEW)
├── dob.schemas.spec.ts (NEW)
├── phone.schemas.spec.ts (NEW)
├── address.schemas.spec.ts (NEW)
└── profile.schemas.spec.ts (NEW)

apps/admin-api-component-tests/src/tests/
└── profile.component.spec.ts (NEW: MongoDB + Firebase integration tests)

apps/admin-e2e/
└── profile-form.spec.ts (NEW: E2E for complete profile form)
```

**Structure Decision**: Web monorepo pattern. Feature extends existing profile page in admin app (no new apps). Shared validation logic in libs/validation (NON-NEGOTIABLE). Business logic (formatting, parsing) in app-specific lib/ folders with zero React dependencies. All new components in PersonalSection expansion + new AddressSection component.

## Complexity Tracking

> **No violations identified - all constitution principles satisfied. No complexity trade-offs required.**
