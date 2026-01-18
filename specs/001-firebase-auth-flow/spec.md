# Feature Specification: Firebase Authentication Flow with MongoDB Profile Storage

**Feature Branch**: `001-firebase-auth-flow`
**Created**: 2026-01-14
**Status**: Draft
**Input**: User description: "Create SignIn/SignUp flow feature. Full Sign In and Sign Up and Sign Out Process. Create user profile after first login: get data from admin/userprofile section. Validate User session in the FE and BE. Protect pages of the admin app. Protect api routes for admin endpoints. Log sign in and sign up events. Log failed sign in events. Integrate with Firebase Username/Password. Save profile data in MongoDB. Use best practices for MongoDB implementation. Use docker images for local development. Use firebase simulator to simulate login. share session between landing page, admin page and apis servers. All frontend to backend communication should be done via rest apis well documented."

## Clarifications

### Session 2026-01-15

- Q: What session management architecture should be used to share authentication state across landing page, admin panel, and API servers? → A: Firebase Admin SDK session cookies with centralized validation service
- Q: What admin permission model should be implemented? → A: Permission-based RBAC system: Users have roles (admin, user, guest), roles have permissions (write, read, list per entity). Admin can modify all entities, user can view all and modify own profile, guest view-only. Permissions configurable per role. Admin-only permission management via UI module in left nav.
- Q: Where should authentication event logs be stored? → A: Cloud logging service - GCP Cloud Logging with structured events
- Q: What is the account lockout duration after rate limit breach? → A: Account lockout handled by Firebase Authentication (built-in rate limiting and security features)
- Q: What are the specific user profile fields structure? → A: Core profile fields (firebaseUID, email, firstName, lastName, displayName, avatarURL, role from RBAC, timestamps) with extensible metadata/preferences object. First name and last name are required during sign up and stored separately from displayName for proper name handling.
- Q: What is the backend architecture for API services? → A: Backend is a separate Fastify application named "admin-api" (not embedded within web or admin apps). The admin-api Fastify app handles all REST API requests and serves the admin application. Backend code must be isolated in its own application within the monorepo.
- Q: What API documentation approach and tooling should be used for developer experience? → A: OpenAPI 3.1 specification with Scalar for interactive documentation. Scalar provides modern developer experience with beautiful dark-mode UI, powerful Try It functionality, and was designed by programmers for programmers. The admin-api Fastify application must generate and maintain the OpenAPI specification for all endpoints.
- Q: What testing strategy should be used for API component testing to ensure realistic database interactions? → A: Component testing strategy using MongoDB Docker images and Firebase Authentication Emulator. API tests must run against real MongoDB containers (not mocked) to validate actual database behavior including queries, indexes, transactions, and error handling. Tests should start/stop Docker containers as part of test lifecycle, seed test data, and verify realistic state changes. This provides higher confidence than unit tests with mocks while remaining fast enough for continuous integration.
- Q: Where should component tests be located in the monorepo structure? → A: Separate project named "admin-api-component-tests" (apps/admin-api-component-tests/) following the same pattern as web/web-e2e. This isolates component testing concerns (Docker management, container lifecycle, infrastructure dependencies) from the admin-api application code, allows independent configuration and CI pipeline treatment, and provides clear separation between unit tests (in admin-api) and component tests (in admin-api-component-tests).

### Session 2026-01-15 (Implementation Planning)

- Q: How should developers set up their local Firebase and MongoDB environments? → A: Firebase Emulator Suite + MongoDB Docker (all local, no cloud needed). This provides fully offline development with fastest local setup and no cloud dependencies.
- Q: What port should the admin-api Fastify server run on, and how should it be deployed? → A: Port 3001. Admin-api serves both API endpoints AND the admin frontend as static files (single server). During development, run `nx dev admin-api` instead of `nx dev admin`. This simplifies deployment and session cookie management.
- Q: What domain should the Firebase session cookies use for cross-app sharing? → A: `domain: 'localhost'` for local development (works across localhost:3000, localhost:3001, localhost:3002). Production will use appropriate domain configuration.
- Q: Should Firebase configuration be duplicated in each app or centralized? → A: Each app has its own `.env.local` file with Firebase config following Next.js conventions. Provide `.env.sample` templates for each app. This allows per-app configuration while maintaining clear separation.
- Q: Should we implement ALL RBAC entities from the spec or just the foundational structure? → A: Implement generic RBAC system with users/profiles/rbac_roles fully implemented, designed to make it easy to add new entities later. This delivers MVP (authentication + user/profile management) while being future-proof for additional entities (jobs, people, etc.).
- Q: What GCP project should be used for Cloud Logging, and how should local development handle logging? → A: Local console logging in development, GCP Cloud Logging in production only. This unblocks local development without requiring GCP credentials while supporting production logging requirements.
- Q: Should password reset be implemented in the initial feature or deferred? → A: Defer password reset to Phase 10 (Polish) after core auth flows work. Focus MVP on sign-up, sign-in, sign-out, session management, and RBAC first. Firebase Authentication provides built-in password reset functionality that can be integrated later.
- Q: How should we handle the transition from the current localStorage auth to Firebase? → A: Clean break - remove localStorage auth entirely and start fresh. The existing auth is temporary (hardcoded passwords, no security) and starting fresh is simplest and most secure. No data migration needed.
- Q: Should component tests be written alongside implementation or after each user story is complete? → A: TDD for unit tests (write first, RED-GREEN-REFACTOR cycle), but component tests written after implementation is working. This maintains TDD discipline for business logic while being pragmatic about Docker test complexity and speed.
- Q: Should OpenAPI spec be hand-written or auto-generated from Fastify schemas? → A: Auto-generate from Fastify route schemas using `@fastify/swagger`. Define schemas once, get both validation and documentation. Less maintenance, guaranteed accuracy between code and docs.

### Session 2026-01-16 (Validation Library and Architecture)

- Q: What validation library should be used for input validation across frontend and backend? → A: Zod for all validation (email, names, passwords, API requests/responses). Zod provides TypeScript-first schema validation with single source of truth for both validation logic and types. Use Zod schemas in both frontend (form validation, React Hook Form integration) and backend (API request validation, domain value objects). This eliminates duplication between frontend validators and backend value objects, ensures consistency, and provides superior developer experience with type inference.

- Q: Where should validation schemas be located in the monorepo structure? → A: **NON-NEGOTIABLE**: All validation schemas MUST be in shared libraries under `libs/` directory (e.g., `libs/validation/` or `libs/schemas/`), never in individual app folders (`apps/web/src/lib/`, `apps/admin-api/src/domain/`, etc.). This ensures reusability across all apps from day one, even if only one app uses them initially. Apps import validation schemas from shared libs. This architectural principle applies to all reusable code including validation, utilities, types, and domain logic.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - New User Registration (Priority: P1)

A new user visits the platform and needs to create an account to access the system. They provide their email address, first name, last name, and password, complete the registration process, and are automatically signed in to begin using the platform.

**Why this priority**: This is the foundation of the authentication system. Without user registration, no other authentication features can be tested or demonstrated. It delivers immediate value by allowing users to create accounts and establishes the core user identity.

**Independent Test**: Can be fully tested by visiting the sign-up page, entering valid credentials, submitting the form, and verifying that a new user account is created in both Firebase and MongoDB with a complete profile. Delivers the core value of user onboarding.

**Acceptance Scenarios**:

1. **Given** a new user visits the sign-up page, **When** they enter a valid email address, first name, last name, a strong password (meeting password requirements), and submit the form, **Then** their account is created in Firebase, a corresponding profile is created in MongoDB with core fields (firebaseUID, email, firstName, lastName, displayName derived from firstName and lastName, avatarURL, role, timestamps) and default metadata, a success message is displayed, and they are automatically signed in with a Firebase session cookie and redirected to the appropriate landing page.

2. **Given** a new user attempts to register, **When** they enter an email address that already exists in the system, **Then** they receive a clear error message indicating the email is already registered and are offered the option to sign in instead or reset their password.

3. **Given** a new user attempts to register, **When** they enter a password that does not meet security requirements (minimum length, complexity), **Then** they receive real-time feedback about password requirements and cannot submit the form until requirements are met.

4. **Given** a new user successfully registers, **When** the system creates their profile in MongoDB, **Then** all core profile fields are initialized (firebaseUID, email, firstName from form, lastName from form, displayName defaults to "firstName lastName", avatarURL defaults to placeholder, role defaults to 'user', timestamps set to current time), the registration event is logged to GCP Cloud Logging with timestamp, user ID, and IP address.

5. **Given** a new user attempts to register, **When** they enter invalid first name or last name (empty, contains numbers, special characters, or is excessively long), **Then** they receive real-time validation feedback indicating name requirements and cannot submit the form until valid names are provided.

---

### User Story 2 - Existing User Sign In (Priority: P2)

An existing user returns to the platform and needs to access their account. They provide their registered email and password, authenticate successfully, and gain access to their personalized experience across all platform applications (landing page, admin panel).

**Why this priority**: This enables returning users to access the system and is essential for demonstrating a complete authentication cycle. It must work across all platform applications (landing page, admin) with shared session state.

**Independent Test**: Can be fully tested by using previously created credentials to sign in on any platform application (landing page or admin), verifying Firebase session cookie creation, confirming access to protected resources, and validating that the session is shared across applications.

**Acceptance Scenarios**:

1. **Given** an existing user visits the sign-in page, **When** they enter their registered email and correct password and submit the form, **Then** they are authenticated via Firebase, a Firebase Admin SDK session cookie is created and synchronized across all applications (landing page, admin, API servers), and they are redirected to their intended destination or default home page.

2. **Given** an existing user attempts to sign in, **When** they enter an incorrect password, **Then** they receive a generic error message (to prevent user enumeration), the failed login attempt is logged to GCP Cloud Logging with timestamp, user identifier, IP address, and attempt count, Firebase Authentication handles rate limiting and potential account lockout, and they are given the option to reset their password.

3. **Given** an existing user has an active Firebase session on one application (e.g., landing page), **When** they navigate to another application (e.g., admin panel), **Then** they are automatically recognized as authenticated via the shared Firebase session cookie without needing to sign in again, and their session remains valid across applications.

4. **Given** an existing user signs in successfully, **When** their authentication is validated, **Then** their user profile data (including RBAC role) is retrieved from MongoDB, their session state is stored in Firebase session cookie and accessible to both frontend and backend, and the successful login event is logged to GCP Cloud Logging with timestamp, user ID, and IP address.

---

### User Story 3 - Authenticated User Sign Out (Priority: P3)

An authenticated user wants to securely end their session and log out of the platform. They initiate sign out from any application (landing page or admin), and their session is terminated across all applications, protecting their account security.

**Why this priority**: This completes the authentication lifecycle and is essential for security, especially on shared devices. It must work across all platform applications to prevent unauthorized access.

**Independent Test**: Can be fully tested by signing in, initiating sign out from any application, and verifying that the Firebase session cookie is terminated across all applications (landing page, admin), the user cannot access protected resources without re-authentication, and the sign-out event is logged to GCP Cloud Logging.

**Acceptance Scenarios**:

1. **Given** an authenticated user is using any application (landing page or admin), **When** they click the sign-out button, **Then** their Firebase session cookie is immediately revoked and terminated across all applications, they are redirected to the sign-in page, and the sign-out event is logged to GCP Cloud Logging with timestamp, user ID, and session duration.

2. **Given** an authenticated user signs out from one application, **When** they attempt to access another application without re-authenticating, **Then** they are redirected to the sign-in page and cannot access any protected resources until they authenticate again.

3. **Given** an authenticated user signs out, **When** the sign-out process completes, **Then** the Firebase session cookie is invalidated on both client and server, any cached user data is cleared, and subsequent API requests are rejected until re-authentication.

---

### User Story 4 - Admin Application Access Protection (Priority: P1)

Only authenticated users with proper RBAC permissions can access the admin application pages and functionality. Unauthenticated users attempting to access admin pages are redirected to sign in, and authenticated users without admin permissions receive appropriate access denied messages.

**Why this priority**: This is a critical security requirement that must be implemented early to protect sensitive admin functionality. It runs parallel to P1 registration because it defines the security boundaries of the system.

**Independent Test**: Can be fully tested by attempting to access admin pages both as an unauthenticated user (should redirect to sign-in) and as authenticated users with different RBAC roles (admin, user, guest), verifying that session validation occurs on both frontend and backend based on role permissions.

**Acceptance Scenarios**:

1. **Given** an unauthenticated user, **When** they attempt to access any admin application page directly via URL, **Then** they are immediately redirected to the sign-in page with a message indicating authentication is required, and the access attempt is logged to GCP Cloud Logging.

2. **Given** an authenticated user with 'admin' role, **When** they navigate to admin pages, **Then** they are granted access based on their role's permissions (admin can modify all entities), the page loads successfully, and their access is logged to GCP Cloud Logging with timestamp, user ID, and accessed resource.

3. **Given** an authenticated user with 'user' or 'guest' role, **When** they attempt to access admin pages requiring modify permissions, **Then** they receive an access denied message based on RBAC evaluation, are redirected to an appropriate page, and the unauthorized access attempt is logged to GCP Cloud Logging.

4. **Given** an authenticated user is accessing admin pages, **When** their Firebase session expires or becomes invalid, **Then** they are automatically signed out, redirected to the sign-in page, and cannot access protected resources until re-authentication.

---

### User Story 5 - API Endpoint Protection (Priority: P1)

All API endpoints serving admin functionality or user-specific data are protected and require valid Firebase authentication. Requests without valid sessions are rejected with appropriate error responses, and all access attempts are logged to GCP Cloud Logging for security monitoring.

**Why this priority**: API protection is equally critical as page protection and must be implemented in parallel to prevent unauthorized data access or manipulation. Without this, frontend protection alone is insufficient.

**Independent Test**: Can be fully tested by making API requests with and without valid Firebase session cookies, verifying that unauthenticated requests are rejected, authenticated requests with proper RBAC permissions succeed, and all attempts are logged to GCP Cloud Logging appropriately.

**Acceptance Scenarios**:

1. **Given** an unauthenticated client, **When** they make a request to any protected API endpoint, **Then** the request is rejected with HTTP 401 Unauthorized status, an appropriate error message is returned, and the unauthorized access attempt is logged to GCP Cloud Logging with timestamp, IP address, and requested endpoint.

2. **Given** an authenticated user with valid Firebase session, **When** they make a request to an API endpoint they have RBAC permission to access, **Then** the request is processed successfully, the appropriate data is returned, and the successful API access is logged to GCP Cloud Logging with timestamp, user ID, role, and endpoint.

3. **Given** an authenticated user with valid Firebase session, **When** they make a request to an API endpoint they do not have RBAC permission to access (e.g., 'user' role attempting write operation), **Then** the request is rejected with HTTP 403 Forbidden status, an appropriate error message is returned, and the unauthorized access attempt is logged to GCP Cloud Logging.

4. **Given** an authenticated user's Firebase session, **When** it expires or becomes invalid during API usage, **Then** subsequent API requests are rejected with HTTP 401 Unauthorized status, the client is notified to re-authenticate, and the session expiration is logged to GCP Cloud Logging.

---

### User Story 6 - User Profile Creation and Management (Priority: P2)

When a user successfully registers for the first time, their profile is automatically created in MongoDB with core fields (firebaseUID, email, displayName, avatarURL, role, timestamps) and extensible metadata. The profile stores user-specific data and preferences that persist across sessions and applications.

**Why this priority**: This builds on P1 registration by adding the data persistence layer. It's P2 because basic registration can work with minimal profile data initially, but comprehensive profile management enhances the user experience.

**Independent Test**: Can be fully tested by completing registration, verifying that a profile document is created in MongoDB with all core fields populated, confirming that profile data (including RBAC role) is retrieved on subsequent sign-ins, and validating that profile updates are persisted correctly.

**Acceptance Scenarios**:

1. **Given** a user successfully completes registration, **When** their account is created in Firebase, **Then** a corresponding profile document is automatically created in MongoDB with core fields (firebaseUID from Firebase, email, displayName defaulting to email prefix, avatarURL placeholder, role defaulting to 'user', createdAt and updatedAt timestamps), an empty metadata object for extensibility, and a link to their Firebase user ID.

2. **Given** an authenticated user with an existing profile, **When** they sign in to any application, **Then** their profile data including RBAC role is retrieved from MongoDB and made available to the application, enabling role-based access control, personalized experience, and user-specific settings.

3. **Given** an authenticated user, **When** they update their profile information (displayName, avatarURL, metadata/preferences), **Then** the changes are validated, persisted to MongoDB, reflected immediately in their current session, and available in subsequent sessions across all applications. Role changes require admin permissions.

4. **Given** a user profile in MongoDB, **When** queried by the system, **Then** the retrieval is optimized using proper MongoDB indexing on frequently accessed fields (firebaseUID, email), and response times meet performance requirements even under concurrent load.

---

### User Story 7 - RBAC Permission Management (Priority: P2)

System administrators with 'admin' role can manage the RBAC permission system through an intuitive admin interface. They can view and modify which permissions are assigned to each role, ensuring proper access control across all entities in the system.

**Why this priority**: This enables flexible permission management and is essential for maintaining security as the system grows. It's P2 because the initial RBAC structure (admin, user, guest roles with default permissions) can be hardcoded, but dynamic management improves operational efficiency.

**Independent Test**: Can be fully tested by signing in as an admin user, navigating to the RBAC management module in the admin left nav, viewing the current roles-permissions matrix, modifying permissions for a role, and verifying that users with that role immediately reflect the permission changes.

**Acceptance Scenarios**:

1. **Given** an authenticated admin user views the admin application left navigation menu, **When** they look at the available menu items, **Then** they see an "RBAC Management" menu item with an appropriate icon (shield or lock icon) clearly visible among other admin options.

2. **Given** an authenticated admin user, **When** they click the "RBAC Management" menu item in the left navigation, **Then** they are navigated to the RBAC management page (/rbac route) and see an intuitive visual interface displaying the roles-permissions matrix.

3. **Given** an admin viewing the RBAC management page, **When** the page loads, **Then** they see a comprehensive roles-permissions matrix displaying all roles (admin, user, guest) and their assigned permissions per entity (users, profiles, rbac, and future entities like jobs, people) with permission types (read, write, list, delete) in an interactive table format with checkboxes for each permission.

4. **Given** an admin viewing the RBAC matrix, **When** they modify permissions for a role (e.g., grant 'user' role write permission on profiles entity), **Then** the changes are validated, persisted to MongoDB in the role configuration, the UI provides immediate feedback (success message), and the changes immediately affect authorization checks for all users with that role.

5. **Given** an admin attempts to modify RBAC permissions, **When** they try to remove all admin RBAC permissions from the admin role while being the only admin user in the system, **Then** the system prevents the change with a clear warning message explaining that at least one admin must retain RBAC management permissions to ensure the system can be administered.

6. **Given** a non-admin authenticated user (user or guest role), **When** they attempt to access the RBAC management page directly via URL or see the left navigation menu, **Then** the "RBAC Management" menu item is hidden from their view, and if they attempt direct URL access, they receive an "Access Denied" message with HTTP 403 Forbidden status, and the unauthorized attempt is logged to GCP Cloud Logging.

7. **Given** the system is being set up for the first time with no existing RBAC roles, **When** an admin runs the database seed script or initialization command, **Then** the system creates default RBAC roles (admin with full permissions, user with limited permissions, guest with read-only permissions) in MongoDB, ensuring the RBAC system is ready for immediate use without manual configuration.

8. **Given** an admin wants to create a new RBAC role from scratch, **When** they access the RBAC management interface, **Then** they see a "Create New Role" button that opens a form allowing them to specify role name, display name, description, and select initial permissions from the available entities and operations, with the new role being saved to MongoDB and immediately available for assignment to users.

---

### Edge Cases

- **Concurrent Sign-In Attempts**: What happens when a user attempts to sign in from multiple devices or browsers simultaneously? System should allow multiple active Firebase sessions with appropriate session tracking and logging to GCP Cloud Logging.

- **Session Expiration During Activity**: How does the system handle Firebase session expiration while the user is actively using the application? System should detect expired sessions, notify the user gracefully, preserve their work if possible, and redirect to sign-in.

- **Partial Profile Creation Failure**: What happens if user registration succeeds in Firebase but profile creation in MongoDB fails? System should implement compensating transactions to ensure data consistency, either rolling back Firebase user creation or retrying MongoDB profile creation with appropriate error handling.

- **Network Interruption During Authentication**: How does the system handle network failures during sign-in, sign-up, or sign-out? System should provide clear error messages, maintain idempotency (repeated requests don't create duplicate accounts), and allow users to retry the operation.

- **Malformed or Missing Session Tokens**: What happens when API requests contain invalid, expired, or missing Firebase session cookies? System should validate all session cookies using Firebase Admin SDK, reject requests with clear error messages, and log suspicious patterns to GCP Cloud Logging that might indicate security threats.

- **Rapid Failed Login Attempts**: How does the system respond to multiple consecutive failed login attempts (potential brute-force attack)? Firebase Authentication handles rate limiting and account lockout automatically based on its built-in security features. The system logs all failed attempts to GCP Cloud Logging for security analysis and monitoring.

- **MongoDB Connection Failures**: What happens when MongoDB is unavailable during registration or profile retrieval? System should gracefully handle database unavailability, provide appropriate error messages to users, implement retry logic with exponential backoff, and maintain system stability.

- **Session Synchronization Across Applications**: How does the system ensure session state remains consistent when users navigate between landing page, admin panel, and make API calls? System uses Firebase Admin SDK session cookies which are automatically shared across all applications under the same domain, with centralized validation service ensuring consistency.

- **Password Reset Flow Interruption**: What happens if a user initiates password reset but doesn't complete it, or if the reset token expires? System should handle incomplete flows gracefully using Firebase Authentication's built-in password reset, expire unused tokens after a reasonable time, and allow users to request new reset tokens.

- **Special Characters in User Input**: How does the system handle email addresses or names with special characters, Unicode, or unusual formats? System should validate and sanitize all input, support international characters, and prevent injection attacks.

- **RBAC Role Changes While User Active**: What happens when an admin changes a user's role or role permissions while that user has an active session? System should either require re-authentication for permission changes to take effect, or implement real-time permission validation on each request using current role data from MongoDB.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: System MUST allow new users to register accounts by providing email address, first name, last name, and password through a dedicated sign-up interface accessible from the landing page and admin application.

- **FR-002**: System MUST validate email addresses for proper format (RFC 5322 standard) during registration and sign-in, rejecting invalid formats with clear error messages.

- **FR-003**: System MUST validate first name and last name during registration to ensure they are valid names: non-empty, containing only alphabetic characters (including international characters), spaces, hyphens, and apostrophes, with a minimum length of 1 character and maximum length of 50 characters per field, rejecting invalid names with clear error messages.

- **FR-004**: System MUST enforce password requirements during registration: minimum 8 characters, at least one uppercase letter, one lowercase letter, one number, and one special character.

- **FR-005**: System MUST create user accounts in Firebase Authentication using email/password provider when registration is successful.

- **FR-006**: System MUST automatically create a corresponding user profile document in MongoDB immediately after successful Firebase account creation, populated with core fields: firebaseUID (from Firebase), email, firstName (from registration form), lastName (from registration form), displayName (defaults to "firstName lastName"), avatarURL (defaults to placeholder), role (defaults to 'user'), createdAt and updatedAt timestamps, and empty metadata object for extensibility.

- **FR-007**: System MUST allow existing users to sign in using their registered email address and password through a dedicated sign-in interface accessible from all applications.

- **FR-008**: System MUST validate user credentials against Firebase Authentication and reject invalid credentials with generic error messages (to prevent user enumeration).

- **FR-009**: System MUST create Firebase Admin SDK session cookies for successfully signed-in users that are valid across all platform applications (landing page, admin panel, API servers) with centralized validation service.

- **FR-010**: System MUST allow authenticated users to sign out from any application, immediately revoking their Firebase session cookie across all applications.

- **FR-011**: System MUST validate Firebase session cookies on both frontend and backend for all protected resources (pages and API endpoints) using Firebase Admin SDK.

- **FR-012**: System MUST redirect unauthenticated users attempting to access protected admin pages to the sign-in page with appropriate messaging.

- **FR-013**: System MUST protect all admin API endpoints by requiring valid Firebase session cookies and evaluating RBAC permissions, rejecting unauthenticated requests with HTTP 401 status and unauthorized requests with HTTP 403 status.

- **FR-014**: System MUST log all successful sign-in events to GCP Cloud Logging including timestamp, user identifier (Firebase UID), IP address, and user agent.

- **FR-015**: System MUST log all successful sign-up (registration) events to GCP Cloud Logging including timestamp, user identifier (Firebase UID), email address, IP address, and user agent.

- **FR-016**: System MUST log all failed sign-in attempts to GCP Cloud Logging including timestamp, attempted email address (without storing password), IP address, user agent, and failure reason (invalid credentials, account locked, etc.).

- **FR-017**: System MUST log all sign-out events to GCP Cloud Logging including timestamp, user identifier, and session duration.

- **FR-018**: System MUST log all unauthorized access attempts to protected pages and API endpoints to GCP Cloud Logging including timestamp, attempted resource, IP address, authentication status, and RBAC role/permissions evaluation result.

- **FR-019**: System MUST rely on Firebase Authentication's built-in rate limiting and account lockout features to prevent brute-force attacks. All rate limiting events are logged to GCP Cloud Logging for monitoring.

- **FR-020**: System MUST use Docker containers for local development environment including Firebase Authentication Emulator and MongoDB instance.

- **FR-021**: System MUST use Firebase Authentication Emulator for local development and testing to avoid consuming production Firebase resources.

- **FR-022**: System MUST communicate between frontend applications (landing page, admin) and backend API servers exclusively via RESTful HTTP APIs with Firebase session cookies for authentication.

- **FR-023**: System MUST provide comprehensive API documentation for all authentication and user management endpoints using OpenAPI 3.1 specification and Scalar interactive documentation interface, including request/response formats, authentication requirements (Firebase session cookie), RBAC permission requirements, error codes, and example usage with working Try It functionality.

- **FR-024**: System MUST implement MongoDB best practices including proper indexing (on firebaseUID, email), connection pooling, error handling, and data validation using schemas.

- **FR-025**: System MUST store user profile data in MongoDB with core schema: firebaseUID (string, indexed, unique), email (string, indexed), firstName (string, required), lastName (string, required), displayName (string, derived from firstName and lastName), avatarURL (string), role (string, references RBAC role), createdAt (timestamp), updatedAt (timestamp), metadata (object, extensible for preferences and custom fields), ensuring referential integrity with Firebase user IDs.

- **FR-026**: System MUST retrieve and provide user profile data including RBAC role from MongoDB to authenticated applications, enabling role-based access control, personalization, and user-specific functionality.

- **FR-027**: System MUST implement Firebase Admin SDK session cookies as the session sharing mechanism to maintain consistent authentication state across landing page, admin panel, and API servers with centralized validation service.

- **FR-028**: System MUST handle Firebase Authentication errors gracefully (network errors, service unavailable, etc.) and provide user-friendly error messages without exposing sensitive system information.

- **FR-029**: System MUST handle MongoDB connection errors and query failures gracefully with appropriate fallback behavior, user notifications, and system stability preservation.

- **FR-030**: System MUST validate all user inputs (email, firstName, lastName, password, profile fields) on both client and server side to prevent injection attacks and ensure data integrity.

- **FR-031**: System MUST implement password reset functionality allowing users to securely reset forgotten passwords via email verification link using Firebase Authentication's built-in password reset flow.

- **FR-032**: System MUST implement permission-based RBAC system where users have roles, roles have permissions (read, write, list, delete) per entity (users, profiles, jobs, people, etc.). Initial roles: 'admin' (can modify all entities), 'user' (can view all data and modify own profile), 'guest' (view-only access).

- **FR-033**: System MUST allow only users with 'admin' role to modify the RBAC permissions matrix (add/remove permissions from roles) and modify user role assignments.

- **FR-034**: System MUST provide an admin module accessible via left navigation that displays an intuitive visual interface for viewing and modifying the roles-permissions matrix.

- **FR-035**: System MUST store RBAC configuration (roles and their permission mappings) in MongoDB with proper schema validation and indexing for efficient permission lookups during authorization checks.

- **FR-036**: System MUST evaluate RBAC permissions on every protected API request and admin page access, checking if the authenticated user's role has the required permission for the requested operation and entity.

- **FR-036a**: The admin application left navigation menu MUST include an "RBAC Management" menu item (with shield or lock icon) that is visible only to users with 'admin' role and navigates to the RBAC management page at /rbac route when clicked.

- **FR-036b**: The RBAC management page (/rbac) MUST implement conditional rendering that checks the authenticated user's role and displays the permissions management interface only to admin users, while showing an "Access Denied" message to non-admin users.

- **FR-036c**: The RBAC management interface MUST display an interactive roles-permissions matrix table showing all existing roles (rows) and all entity-operation combinations (columns), with checkboxes indicating which permissions are currently assigned to each role.

- **FR-036d**: The roles-permissions matrix MUST support real-time permission toggling where admins can check/uncheck permission checkboxes for any role, with changes tracked as unsaved modifications and a "Save Changes" button that becomes enabled when modifications are present.

- **FR-036e**: System MUST provide a "Create New Role" button on the RBAC management page that opens a modal or form allowing admins to create new RBAC roles by specifying: role name (unique identifier), display name (user-friendly label), description (role purpose), and initial permission selections for entities and operations.

- **FR-036f**: The create new role form MUST validate that the role name is unique (not already in use), follows naming conventions (lowercase, alphanumeric with underscores), and that at least one permission is selected before allowing role creation.

- **FR-036g**: System MUST provide a database seed script or initialization command (e.g., `npm run seed:rbac` or executed on first application start) that creates default RBAC roles in MongoDB: 'admin' role with full permissions across all entities, 'user' role with read/write on own profile and read on other entities, and 'guest' role with read-only permissions across all entities.

- **FR-036h**: The RBAC seed script MUST be idempotent, checking if default roles already exist before attempting to create them, and must not overwrite or modify existing role configurations to preserve any admin customizations made after initial setup.

- **FR-037**: System MUST implement backend API services as a separate Fastify application named "admin-api" within the monorepo (apps/admin-api), isolated from web and admin frontend applications.

- **FR-038**: The admin-api Fastify application MUST handle all RESTful API requests for authentication, user management, profile operations, and RBAC management without containing any frontend code or components.

- **FR-039**: The admin-api Fastify application MUST serve the admin frontend application as static files while handling all admin API endpoints.

- **FR-040**: Web application (landing page) and admin application frontends MUST NOT contain backend logic, database connections, or Firebase Admin SDK code. All backend operations must be delegated to the admin-api Fastify application via REST API calls.

- **FR-041**: The admin-api Fastify application MUST implement Firebase Admin SDK for session cookie validation, user authentication verification, and token management.

- **FR-042**: The admin-api Fastify application MUST establish and manage MongoDB connections with connection pooling, implementing all database operations for user profiles, RBAC configuration, and application data.

- **FR-043**: The admin-api Fastify application MUST integrate with GCP Cloud Logging SDK for structured logging of all authentication events, API access attempts, and RBAC permission evaluations.

- **FR-044**: The admin-api Fastify application MUST generate and maintain an OpenAPI 3.1 specification document for all REST API endpoints, automatically updated as endpoints are added or modified, describing request/response schemas, authentication requirements, RBAC permissions, error responses, and validation rules.

- **FR-045**: System MUST provide interactive API documentation using Scalar integrated with the admin-api Fastify application, accessible to developers for exploring and testing API endpoints with Try It functionality, authentication support, and example requests.

- **FR-046**: OpenAPI specification MUST include complete endpoint definitions with HTTP methods, path parameters, query parameters, request body schemas (with TypeScript-compatible types), response schemas for success and error cases, authentication/authorization requirements (Firebase session cookie, RBAC permissions), and realistic example payloads for all endpoints.

- **FR-047**: System MUST create a separate component testing project named "admin-api-component-tests" (apps/admin-api-component-tests/) following the web/web-e2e pattern to isolate component testing concerns from the admin-api application code.

- **FR-048**: The admin-api-component-tests project MUST implement component testing strategy for admin-api endpoints using MongoDB Docker containers and Firebase Authentication Emulator to validate API behavior against realistic database state rather than mocks.

- **FR-049**: Component tests MUST automatically start and stop MongoDB Docker containers as part of the test lifecycle, ensuring test isolation and clean state for each test suite without manual container management.

- **FR-050**: Component tests MUST seed MongoDB with test fixtures (users, roles, permissions) before test execution and clean up test data after completion, ensuring predictable test state and avoiding test interdependencies.

- **FR-051**: Component tests MUST validate actual MongoDB behavior including query execution, index usage, transaction handling, constraint validation, and error conditions (connection failures, duplicate keys, validation errors) that cannot be accurately tested with mocks.

- **FR-052**: Component tests MUST verify complete API request-response cycles including authentication (Firebase session cookie validation), authorization (RBAC permission checks), database operations (CRUD on user profiles, role configuration), logging to GCP Cloud Logging, and error handling.

- **FR-053**: Component test suite MUST run in continuous integration (CI) environment with acceptable execution time (target: under 5 minutes for full suite) to provide fast feedback while maintaining realistic test coverage.

- **FR-054**: The admin-api-component-tests project MUST have its own configuration (Jest, TypeScript), dependencies (Docker management libraries like testcontainers), and CI pipeline definition, independent from the admin-api application but able to import and test admin-api code.

### Key Entities

- **User Account (Firebase)**: Represents the authentication identity managed by Firebase Authentication. Contains email, password hash (managed by Firebase), unique user ID (UID), email verification status, creation timestamp, and last sign-in timestamp. Links to User Profile via UID.

- **User Profile (MongoDB)**: Represents the persistent user data and preferences stored in MongoDB. Contains firebaseUID (string, indexed, unique, foreign key to Firebase), email (string, indexed), firstName (string, required, user's first name from registration), lastName (string, required, user's last name from registration), displayName (string, user's display name derived from "firstName lastName"), avatarURL (string, URL to profile avatar), role (string, references RBAC role configuration), createdAt (timestamp, account creation time), updatedAt (timestamp, last profile update time), metadata (object, extensible for user preferences, settings, and custom fields), and status (string, values: active, suspended, deleted).

- **Authentication Session**: Represents an active user session managed via Firebase Admin SDK session cookies. Contains session identifier (Firebase session cookie token), Firebase UID, creation timestamp, expiration timestamp (managed by Firebase), IP address, user agent, and last activity timestamp. Shared across landing page, admin panel, and API servers via cookie-based authentication.

- **RBAC Role Configuration (MongoDB)**: Represents a role in the permission system. Contains role name (string, unique identifier like 'admin', 'user', 'guest'), display name (string, human-readable name), description (string, role purpose), permissions (array of objects with entity name and allowed operations: read, write, list, delete), createdAt (timestamp), updatedAt (timestamp). Used for authorization decisions across all protected resources.

- **RBAC Permission**: Represents a specific permission granted to a role for an entity. Contains entity name (string, e.g., 'users', 'profiles', 'jobs', 'people'), operations (array of strings: 'read', 'write', 'list', 'delete'), and conditions (optional object for attribute-based constraints, e.g., "own profile only").

- **Admin Permission**: Deprecated - replaced by RBAC Role Configuration. User authorization level for admin application access is now determined by the user's role and that role's permissions in the RBAC system.

- **Backend API Application (admin-api)**: Represents the separate backend service that handles all REST API requests. Named "admin-api" and located at apps/admin-api in the monorepo. Built with Fastify framework, contains Firebase Admin SDK integration for session validation, MongoDB connection for data persistence, GCP Cloud Logging integration for structured logging, RBAC permission evaluation logic, and serves the admin frontend as static files. Completely isolated from web and admin frontend applications with no frontend code dependencies.

- **Component Test Project (admin-api-component-tests)**: Represents the separate testing project for validating admin-api behavior with realistic infrastructure. Named "admin-api-component-tests" and located at apps/admin-api-component-tests in the monorepo. Uses Jest for test execution, Docker/testcontainers for MongoDB container management, Firebase Authentication Emulator for auth testing, test fixtures for seeding data, and comprehensive assertions for validating API request-response cycles. Independent configuration and CI pipeline separate from admin-api, but imports admin-api code for testing. Provides component-level testing (between unit and e2e) with real database validation.

## Technical Implementation Guidance

### RBAC Left Navigation Menu Implementation

**Location**: `apps/admin/src/components/navigation/` or equivalent navigation component

**Requirements**:

1. Add "RBAC Management" menu item to the admin left navigation
2. Use Shield icon (from lucide-react or shadcn/ui icon set)
3. Implement conditional rendering based on user role (visible only to 'admin' role)
4. Navigate to `/rbac` route when clicked

**Implementation Pattern**:

```typescript
// Fetch user profile to check role
const { user } = await getProfile(); // or use React context

// Conditional menu item rendering
{user?.role === 'admin' && (
  <NavItem
    href="/rbac"
    icon={<Shield />}
    label="RBAC Management"
  />
)}
```

### RBAC Management Page Structure

**Location**: `apps/admin/src/app/rbac/page.tsx`

**Components to Build**:

1. **Main RBAC Page Component** (`/rbac/page.tsx`)
   - Server-side or client-side component with role check
   - Fetch current user profile and verify admin role
   - If not admin: Display "Access Denied" message
   - If admin: Render PermissionsMatrix component and CreateRoleButton

2. **PermissionsMatrix Component** (`/rbac/components/PermissionsMatrix/`)
   - Fetch all roles and their permissions from API
   - Display interactive table/matrix:
     - Rows: Role names (admin, user, guest, custom roles)
     - Columns: Entity-operation combinations (users:read, users:write, profiles:read, etc.)
     - Cells: Checkboxes for each permission
   - Track unsaved changes in component state
   - "Save Changes" button (disabled when no changes)
   - Handle permission toggle with admin protection validation
   - Display success/error messages after save

3. **CreateRoleForm Component** (`/rbac/components/CreateRoleForm/`)
   - Modal or inline form triggered by "Create New Role" button
   - Form fields:
     - Role Name (unique, lowercase, alphanumeric with underscores)
     - Display Name (user-friendly label)
     - Description (role purpose)
     - Initial Permissions (checkbox grid for entities × operations)
   - Validation:
     - Role name uniqueness check via API
     - At least one permission must be selected
     - Proper naming convention (no spaces, special chars except underscore)
   - Submit creates new role in MongoDB via API
   - Close modal and refresh PermissionsMatrix on success

### RBAC Seed Script Implementation

**Location**: `scripts/seed-rbac.ts` or `apps/admin-api/src/scripts/seed-rbac.ts`

**Purpose**: Create default RBAC roles on first setup

**Requirements**:

1. Check if roles already exist (idempotent)
2. Create three default roles if missing:
   - **admin**: Full permissions (read, write, list, delete) on all entities (users, profiles, rbac)
   - **user**: Read/write on own profile (profiles:read, profiles:write), read on other entities (users:read, users:list)
   - **guest**: Read-only permissions (profiles:read, users:read)
3. Insert roles into MongoDB `rbac_roles` collection
4. Log success/failure

**Execution**:

```bash
# Manual execution
npm run seed:rbac

# Or auto-execute on first app start (check in main.ts)
if (!(await roleExists('admin'))) {
  await seedDefaultRoles();
}
```

**MongoDB Schema for RBAC Roles**:

```typescript
interface RBACRole {
  roleName: string; // 'admin', 'user', 'guest'
  displayName: string; // 'Administrator', 'User', 'Guest'
  description: string; // Role purpose
  permissions: Array<{
    entity: string; // 'users', 'profiles', 'rbac'
    operations: string[]; // ['read', 'write', 'list', 'delete']
  }>;
  createdAt: Date;
  updatedAt: Date;
}
```

### API Endpoints for RBAC Management

**Backend Routes** (already implemented in Phase 8):

- `GET /api/rbac/roles` - List all roles with permissions
- `GET /api/rbac/roles/:roleName` - Get specific role
- `PATCH /api/rbac/roles/:roleName` - Update role permissions
- `POST /api/rbac/roles` - Create new role (to be implemented if not present)

**Frontend API Client** (already implemented):

- Location: `apps/admin/src/lib/api-client/rbac-client.ts`
- Functions: `getRoles()`, `getRole(roleName)`, `updateRole(roleName, updates)`, `createRole(roleData)` (if implementing)

### UI Component Library

**Recommended shadcn/ui Components**:

- `Table` - For permissions matrix
- `Checkbox` - For permission toggles
- `Button` - For "Save Changes", "Create New Role"
- `Dialog` or `Sheet` - For create role modal/form
- `Form` + `Input` - For role creation form
- `Alert` - For success/error messages
- `Badge` - For role labels/status indicators
- `Card` - For wrapping the permissions matrix

### Testing Requirements

**E2E Tests** (already implemented in Phase 8):

- Navigate to RBAC page as admin
- Verify permissions matrix displays
- Toggle permission and save
- Verify persistence after page reload
- Access denied for non-admin users

**Additional Tests Needed for Create Role Feature**:

- Open create role form
- Fill valid role data
- Submit and verify new role appears in matrix
- Validate uniqueness constraint (duplicate role name rejected)
- Validate naming convention enforcement

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Users can complete account registration in under 2 minutes from landing on the sign-up page to successful account creation and automatic sign-in.

- **SC-002**: Users can successfully sign in and access protected resources in under 10 seconds from entering credentials to viewing their intended destination.

- **SC-003**: User sessions remain valid and synchronized across all platform applications (landing page, admin, APIs) via Firebase session cookies with seamless navigation requiring no additional authentication for at least 24 hours or until explicit sign-out.

- **SC-004**: System successfully prevents 100% of unauthenticated access attempts to protected admin pages and API endpoints, redirecting or rejecting all unauthorized requests based on Firebase session validation and RBAC permissions.

- **SC-005**: System handles at least 100 concurrent user sign-ins without degradation in response time or error rate increase.

- **SC-006**: All authentication events (sign-in, sign-up, sign-out, failed attempts, unauthorized access) are logged to GCP Cloud Logging with complete information within 1 second of event occurrence, with 100% log capture rate.

- **SC-007**: Failed authentication attempts are logged to GCP Cloud Logging with sufficient detail to identify and investigate security incidents, including 95% accuracy in capturing relevant context (IP address, timestamp, attempted credentials).

- **SC-008**: User profile data including RBAC role is retrieved from MongoDB and made available to applications within 200 milliseconds for 95% of requests, even under concurrent load.

- **SC-009**: Local development environment with Firebase Emulator and MongoDB Docker containers can be set up and running by new developers in under 15 minutes following documentation.

- **SC-010**: API documentation is complete and accurate enough that a new developer can successfully integrate with authentication endpoints (Firebase session cookies, RBAC permissions) without additional guidance, measured by 90% success rate in integration tasks.

- **SC-011**: System maintains 99.9% uptime for authentication services, with graceful degradation and user-friendly error messages during service interruptions.

- **SC-012**: MongoDB queries for user profiles, RBAC role configuration, and authentication data complete within 50 milliseconds for 99% of requests, demonstrating proper indexing and optimization.

- **SC-013**: Firebase Authentication's built-in rate limiting effectively prevents brute-force attacks with 100% effectiveness, with all rate limiting events logged to GCP Cloud Logging.

- **SC-014**: Password validation during registration successfully enforces security requirements with 100% accuracy, rejecting weak passwords and accepting strong passwords correctly.

- **SC-015**: Session synchronization across applications via Firebase session cookies works correctly in 99% of cases, with users experiencing seamless authentication state when navigating between landing page, admin panel, and making API calls.

- **SC-016**: RBAC permission checks complete within 50 milliseconds for 99% of authorization requests, ensuring responsive access control without degrading user experience.

- **SC-017**: Admin users can successfully view and modify the RBAC permissions matrix through the admin UI, with changes taking effect immediately (within 1 second) for all subsequent authorization checks.

- **SC-018**: The admin-api Fastify application is completely isolated from frontend applications with zero frontend code dependencies, verified by code analysis showing no imports of React, Next.js, or UI components in the admin-api codebase.

- **SC-019**: The admin-api application successfully serves the admin frontend as static files and handles all API requests with proper separation of concerns, measured by successful deployment and operation of both concerns from a single Fastify server.

- **SC-020**: API documentation using Scalar is accessible to developers and includes working Try It functionality for all endpoints with proper authentication support, measured by 90% success rate when developers attempt to explore and test endpoints using the interactive documentation without additional guidance.

- **SC-021**: Component test suite achieves 80% minimum code coverage (90% target) on admin-api business logic including authentication, authorization, database operations, and error handling, with tests validating behavior against real MongoDB containers.

- **SC-022**: Component tests execute in under 5 minutes in CI environment for the complete suite including Docker container startup, test data seeding, test execution, and cleanup, providing fast feedback for developers.

- **SC-023**: Component tests successfully detect database-related bugs that would be missed by unit tests with mocks, measured by catching at least 95% of issues related to queries, indexes, constraints, transactions, and MongoDB-specific behavior during development.

- **SC-024**: Component test failures provide clear error messages indicating the specific API endpoint, test scenario, expected behavior, actual behavior, and relevant database state to enable rapid debugging without manual investigation.

- **SC-025**: The "RBAC Management" menu item appears in the admin left navigation for users with 'admin' role and is hidden from non-admin users (user, guest roles) in 100% of cases, verified through UI rendering and user role checks.

- **SC-026**: Admin users can successfully access the RBAC management page at /rbac route by clicking the left navigation menu item, with page load completing in under 2 seconds for 95% of requests.

- **SC-027**: Non-admin users attempting to access the RBAC management page receive an "Access Denied" message in 100% of cases, with the unauthorized attempt logged to GCP Cloud Logging.

- **SC-028**: The RBAC seed script successfully creates default roles (admin, user, guest) with proper permissions in MongoDB when executed, completing in under 5 seconds and remaining idempotent on subsequent executions (not duplicating or overwriting existing roles).

- **SC-029**: Admin users can create new custom RBAC roles through the "Create New Role" form with all required fields (role name, display name, description, initial permissions), with the new role immediately appearing in the permissions matrix and available for user assignment within 1 second of creation.

- **SC-030**: The create role form validates role name uniqueness and naming conventions (lowercase, alphanumeric with underscores) with 100% accuracy, rejecting invalid submissions with clear error messages and preventing duplicate role creation.
