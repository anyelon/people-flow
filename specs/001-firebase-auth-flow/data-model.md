# Data Model: Firebase Authentication Flow with MongoDB Profile Storage

**Feature**: 001-firebase-auth-flow | **Date**: 2026-01-15

## Overview

This document defines the data model for Firebase Authentication with MongoDB profile storage. All entities, fields, relationships, validation rules, and state transitions are documented to guide implementation.

## Entity Relationship Diagram

```text
┌─────────────────────────┐
│   User Account          │
│   (Firebase Auth)       │
│                         │
│ - UID (PK)             │◄────┐
│ - email                │     │
│ - passwordHash         │     │
│ - emailVerified        │     │
│ - createdAt            │     │
│ - lastSignInAt         │     │
└─────────────────────────┘     │
                                │ 1:1
                                │
┌─────────────────────────┐     │
│   User Profile          │     │
│   (MongoDB)             │     │
│                         │     │
│ - _id (PK)             │     │
│ - firebaseUID (FK)     │─────┘
│ - email                │
│ - firstName            │
│ - lastName             │
│ - displayName          │
│ - avatarURL            │
│ - role ────────────────┼────────┐
│ - createdAt            │        │
│ - updatedAt            │        │ N:1
│ - metadata             │        │
│ - status               │        │
└─────────────────────────┘        │
                                   │
                                   │
┌────────────────────────────┐    │
│   RBAC Role Configuration  │    │
│   (MongoDB)                │    │
│                            │    │
│ - _id (PK)                │◄───┘
│ - roleName (UK)           │
│ - displayName             │
│ - description             │
│ - permissions []          │
│   - entity                │
│   - operations []         │
│   - conditions {}         │
│ - createdAt               │
│ - updatedAt               │
└────────────────────────────┘

┌─────────────────────────┐
│   Authentication        │
│   Session               │
│   (Firebase Cookie)     │
│                         │
│ - sessionCookie        │
│ - firebaseUID (FK)     │────┐
│ - createdAt            │    │
│ - expiresAt            │    │ N:1
│ - ipAddress            │    │
│ - userAgent            │    │
│ - lastActivityAt       │    │
└─────────────────────────┘    │
                               │
                               └───► User Account (Firebase)
```

## Entities

### 1. User Account (Firebase Authentication)

**Description**: Authentication identity managed by Firebase Authentication service. Contains credentials and authentication-related data. Not directly stored or managed by application code.

**Storage**: Firebase Authentication (managed service)

**Fields**:

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| UID | string | Yes | Firebase-generated UUID | Unique user identifier (primary key) |
| email | string | Yes | RFC 5322 email format | User's email address (unique) |
| passwordHash | string | Yes | Firebase-managed | Password hash (never exposed to app) |
| emailVerified | boolean | Yes | true/false | Email verification status |
| createdAt | timestamp | Yes | ISO 8601 | Account creation time |
| lastSignInAt | timestamp | No | ISO 8601 | Last successful sign-in time |

**Relationships**:
- **1:1 with User Profile**: Each Firebase user has exactly one profile in MongoDB (foreign key: firebaseUID)
- **1:N with Authentication Session**: One user can have multiple active sessions

**Validation Rules**:
- Email MUST be unique across all users
- Email MUST conform to RFC 5322 standard
- Password MUST meet requirements: 8+ characters, uppercase, lowercase, number, special character (enforced by Firebase)

**State Transitions**:
```text
[Not Created] ──sign-up──> [Created, Not Verified]
[Created, Not Verified] ──verify-email──> [Created, Verified]
[Created, Verified] ──sign-in──> [Active Session]
[Active Session] ──sign-out──> [No Active Session]
[Any State] ──disable-account──> [Disabled]
[Disabled] ──enable-account──> [Created, Verified]
```

**Access Patterns**:
- Sign-up: Create new user with email/password
- Sign-in: Verify credentials and create session cookie
- Verify email: Confirm email ownership
- Reset password: Send email with reset link
- Disable/enable account: Admin action

---

### 2. User Profile (MongoDB)

**Description**: Persistent user data and preferences stored in MongoDB. Contains profile information, RBAC role, and extensible metadata. Linked to Firebase user via firebaseUID.

**Storage**: MongoDB `users` collection

**Collection Name**: `users`

**Fields**:

| Field | Type | Required | Indexed | Validation | Default | Description |
|-------|------|----------|---------|------------|---------|-------------|
| _id | ObjectId | Yes | Primary | MongoDB-generated | - | Document identifier |
| firebaseUID | string | Yes | Unique | Valid Firebase UID | - | Foreign key to Firebase user |
| email | string | Yes | Unique | RFC 5322 email format | - | User's email (synced from Firebase) |
| firstName | string | Yes | No | 1-50 chars, alphabetic + spaces/hyphens/apostrophes | - | User's first name |
| lastName | string | Yes | No | 1-50 chars, alphabetic + spaces/hyphens/apostrophes | - | User's last name |
| displayName | string | Yes | No | 1-100 chars | "firstName lastName" | User's display name (derived) |
| avatarURL | string | No | No | Valid URL or empty string | Empty string | URL to user's avatar image |
| role | string | Yes | Indexed | Valid role name from RBAC roles | 'user' | User's RBAC role (FK to rbac_roles.roleName) |
| createdAt | Date | Yes | No | ISO 8601 timestamp | Current time | Profile creation timestamp |
| updatedAt | Date | Yes | No | ISO 8601 timestamp | Current time | Last profile update timestamp |
| metadata | object | Yes | No | Valid JSON object | {} | Extensible metadata (preferences, settings, custom fields) |
| status | string | Yes | No | Enum: 'active', 'suspended', 'deleted' | 'active' | Account status |

**Indexes**:
```javascript
db.users.createIndex({ firebaseUID: 1 }, { unique: true });
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ role: 1 });
```

**Relationships**:
- **1:1 with User Account (Firebase)**: Foreign key firebaseUID references Firebase UID
- **N:1 with RBAC Role Configuration**: Foreign key role references rbac_roles.roleName

**Validation Rules**:
- firebaseUID MUST be unique and match existing Firebase user
- email MUST be unique and match Firebase user's email
- firstName MUST be 1-50 characters, alphabetic characters + spaces + hyphens + apostrophes (international characters supported: é, ñ, ü, etc.)
- lastName MUST be 1-50 characters, same rules as firstName
- displayName defaults to "firstName lastName", updatable by user
- avatarURL MUST be valid URL or empty string
- role MUST reference existing role in rbac_roles collection
- status MUST be one of: 'active', 'suspended', 'deleted'
- metadata MUST be valid JSON object (no schema enforcement, fully extensible)

**State Transitions**:
```text
[Not Created] ──registration──> [Active]
[Active] ──suspend──> [Suspended]
[Suspended] ──unsuspend──> [Active]
[Active/Suspended] ──delete──> [Deleted]
[Deleted] ──(no transition)──> (Permanent)
```

**Access Patterns**:
- Create profile: On user registration (after Firebase account creation)
- Read profile: By firebaseUID (most common), by email (rare)
- Update profile: Update firstName, lastName, displayName, avatarURL, metadata
- Update role: Admin-only operation
- Update status: Admin-only operation (suspend, unsuspend, soft delete)
- List users: Admin-only, paginated, filterable by role/status

**MongoDB Schema Validation**:
```javascript
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["firebaseUID", "email", "firstName", "lastName", "displayName", "role", "createdAt", "updatedAt", "metadata", "status"],
      properties: {
        firebaseUID: { bsonType: "string", minLength: 1 },
        email: { bsonType: "string", pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$" },
        firstName: { bsonType: "string", minLength: 1, maxLength: 50 },
        lastName: { bsonType: "string", minLength: 1, maxLength: 50 },
        displayName: { bsonType: "string", minLength: 1, maxLength: 100 },
        avatarURL: { bsonType: "string" },
        role: { bsonType: "string", minLength: 1 },
        createdAt: { bsonType: "date" },
        updatedAt: { bsonType: "date" },
        metadata: { bsonType: "object" },
        status: { enum: ["active", "suspended", "deleted"] }
      }
    }
  }
});
```

---

### 3. Authentication Session (Firebase Session Cookie)

**Description**: Active user session managed via Firebase Admin SDK session cookies. Session cookie stored as httpOnly cookie on client, validated on server for every protected request.

**Storage**: HTTP cookie (client), validated against Firebase Authentication (server)

**Fields**:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| sessionCookie | string | Yes | Firebase session cookie token (opaque) |
| firebaseUID | string | Yes | User identifier (extracted from validated cookie) |
| createdAt | timestamp | Yes | Session creation time |
| expiresAt | timestamp | Yes | Session expiration time (24 hours default) |
| ipAddress | string | No | Client IP address |
| userAgent | string | No | Client user agent string |
| lastActivityAt | timestamp | No | Last request timestamp |

**Relationships**:
- **N:1 with User Account (Firebase)**: Multiple sessions can belong to one user (e.g., desktop + mobile)

**Validation Rules**:
- sessionCookie MUST be validated using Firebase Admin SDK `verifySessionCookie()`
- sessionCookie MUST NOT be expired (checked on every request)
- sessionCookie MUST have valid signature (Firebase validates)

**State Transitions**:
```text
[Not Created] ──sign-in──> [Active]
[Active] ──sign-out──> [Revoked]
[Active] ──expiration──> [Expired]
[Active] ──validate-fail──> [Invalid]
[Revoked/Expired/Invalid] ──(no transition)──> (Deleted)
```

**Access Patterns**:
- Create session: On successful sign-in (create session cookie from Firebase ID token)
- Validate session: On every protected request (validate cookie, extract firebaseUID)
- Revoke session: On sign-out (revoke cookie via Firebase Admin SDK)
- Refresh session: Before expiration (create new session cookie)

**Cookie Configuration**:
```typescript
{
  httpOnly: true,              // Prevent JavaScript access (XSS protection)
  secure: true,                // HTTPS only in production
  sameSite: 'strict',          // CSRF protection
  maxAge: 60 * 60 * 24 * 1000, // 24 hours
  path: '/',                   // Available to all routes
  domain: '.peopleflow.com'    // Shared across subdomains
}
```

---

### 4. RBAC Role Configuration (MongoDB)

**Description**: Role in the RBAC permission system. Defines a set of permissions granted to users assigned this role. Roles are configurable by administrators.

**Storage**: MongoDB `rbac_roles` collection

**Collection Name**: `rbac_roles`

**Fields**:

| Field | Type | Required | Indexed | Validation | Default | Description |
|-------|------|----------|---------|------------|---------|-------------|
| _id | ObjectId | Yes | Primary | MongoDB-generated | - | Document identifier |
| roleName | string | Yes | Unique | 3-50 chars, lowercase, alphanumeric + underscore | - | Role identifier (e.g., 'admin', 'user', 'guest') |
| displayName | string | Yes | No | 3-100 chars | - | Human-readable role name |
| description | string | No | No | Max 500 chars | Empty string | Role description |
| permissions | array | Yes | No | Array of permission objects | [] | Permissions granted to this role |
| permissions[].entity | string | Yes | No | Valid entity name | - | Entity this permission applies to (e.g., 'users', 'profiles', 'jobs') |
| permissions[].operations | array | Yes | No | Array of operation strings | - | Allowed operations: 'read', 'write', 'list', 'delete' |
| permissions[].conditions | object | No | No | Valid JSON object | {} | Attribute-based access control conditions (e.g., {"ownProfile": true}) |
| createdAt | Date | Yes | No | ISO 8601 timestamp | Current time | Role creation timestamp |
| updatedAt | Date | Yes | No | ISO 8601 timestamp | Current time | Last role update timestamp |

**Indexes**:
```javascript
db.rbac_roles.createIndex({ roleName: 1 }, { unique: true });
```

**Relationships**:
- **1:N with User Profile**: One role assigned to many users (FK: User Profile.role)

**Validation Rules**:
- roleName MUST be unique, lowercase, 3-50 characters, alphanumeric + underscore only
- displayName MUST be 3-100 characters
- permissions MUST be array of valid permission objects
- permissions[].entity MUST be non-empty string
- permissions[].operations MUST be non-empty array containing only: 'read', 'write', 'list', 'delete'
- At least one 'admin' role MUST exist at all times (system constraint)

**Initial Roles** (seeded on first deployment):

**Admin Role**:
```json
{
  "roleName": "admin",
  "displayName": "Administrator",
  "description": "Full system access, can modify all entities and manage permissions",
  "permissions": [
    { "entity": "users", "operations": ["read", "write", "list", "delete"] },
    { "entity": "profiles", "operations": ["read", "write", "list", "delete"] },
    { "entity": "rbac_roles", "operations": ["read", "write", "list", "delete"] },
    { "entity": "jobs", "operations": ["read", "write", "list", "delete"] },
    { "entity": "people", "operations": ["read", "write", "list", "delete"] }
  ]
}
```

**User Role**:
```json
{
  "roleName": "user",
  "displayName": "Standard User",
  "description": "Can view all data and modify own profile",
  "permissions": [
    { "entity": "users", "operations": ["read", "list"] },
    { "entity": "profiles", "operations": ["read", "list", "write"], "conditions": { "ownProfile": true } },
    { "entity": "jobs", "operations": ["read", "list"] },
    { "entity": "people", "operations": ["read", "list"] }
  ]
}
```

**Guest Role**:
```json
{
  "roleName": "guest",
  "displayName": "Guest",
  "description": "View-only access to public data",
  "permissions": [
    { "entity": "users", "operations": ["read", "list"] },
    { "entity": "profiles", "operations": ["read", "list"] },
    { "entity": "jobs", "operations": ["read", "list"] },
    { "entity": "people", "operations": ["read", "list"] }
  ]
}
```

**State Transitions**:
```text
[Not Created] ──create──> [Active]
[Active] ──update-permissions──> [Active]
[Active] ──delete-role──> [Deleted] (only if no users assigned)
```

**Access Patterns**:
- Read role: By roleName (authorization check), list all roles (admin UI)
- Create role: Admin-only operation
- Update role permissions: Admin-only operation
- Delete role: Admin-only operation (prevent if users assigned)
- Check permission: Given (userId, entity, operation), verify if user's role grants permission

**MongoDB Schema Validation**:
```javascript
db.createCollection("rbac_roles", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["roleName", "displayName", "permissions", "createdAt", "updatedAt"],
      properties: {
        roleName: { bsonType: "string", minLength: 3, maxLength: 50, pattern: "^[a-z0-9_]+$" },
        displayName: { bsonType: "string", minLength: 3, maxLength: 100 },
        description: { bsonType: "string", maxLength: 500 },
        permissions: {
          bsonType: "array",
          items: {
            bsonType: "object",
            required: ["entity", "operations"],
            properties: {
              entity: { bsonType: "string", minLength: 1 },
              operations: {
                bsonType: "array",
                minItems: 1,
                items: { enum: ["read", "write", "list", "delete"] }
              },
              conditions: { bsonType: "object" }
            }
          }
        },
        createdAt: { bsonType: "date" },
        updatedAt: { bsonType: "date" }
      }
    }
  }
});
```

---

## Data Model Summary

### Collections (MongoDB)

1. **users**: User profile data linked to Firebase accounts
   - Primary key: `_id` (ObjectId)
   - Foreign keys: `firebaseUID` (Firebase), `role` (rbac_roles.roleName)
   - Indexes: firebaseUID (unique), email (unique), role

2. **rbac_roles**: RBAC role configurations with permissions
   - Primary key: `_id` (ObjectId)
   - Unique key: `roleName`
   - Indexes: roleName (unique)

### External Systems

3. **Firebase Authentication**: User accounts and password management
   - Managed by Firebase service
   - Not directly accessed by application except via Firebase Admin SDK

4. **Firebase Session Cookies**: Active user sessions
   - Stored as HTTP cookies on client
   - Validated server-side via Firebase Admin SDK

### Relationships

- User Account (Firebase) → User Profile (MongoDB): 1:1 via firebaseUID
- User Profile (MongoDB) → RBAC Role (MongoDB): N:1 via role field
- User Account (Firebase) → Authentication Session: 1:N (multiple active sessions per user)

### Data Flow

**Registration**:
```text
1. Client submits email, firstName, lastName, password
2. Admin API validates input
3. Admin API creates Firebase user account
4. Admin API creates MongoDB user profile (firebaseUID from step 3)
5. Admin API creates session cookie
6. Client receives session cookie and user profile
```

**Sign-in**:
```text
1. Client submits email, password
2. Admin API validates credentials via Firebase
3. Admin API retrieves user profile from MongoDB by firebaseUID
4. Admin API creates session cookie
5. Client receives session cookie and user profile
```

**Protected Request**:
```text
1. Client sends request with session cookie
2. Admin API validates session cookie via Firebase
3. Admin API retrieves user profile from MongoDB by firebaseUID
4. Admin API checks RBAC permission (role → permissions)
5. If authorized, process request and return response
6. If unauthorized, return 403 Forbidden
```

**Sign-out**:
```text
1. Client sends sign-out request with session cookie
2. Admin API revokes session cookie via Firebase
3. Client clears session cookie
```

---

## Data Integrity Constraints

### Referential Integrity

1. **User Profile.firebaseUID → User Account (Firebase)**:
   - MUST reference existing Firebase user
   - Enforced by checking Firebase before profile creation
   - Cascade delete: If Firebase user deleted, MongoDB profile should be marked as deleted

2. **User Profile.role → RBAC Role.roleName**:
   - MUST reference existing role in rbac_roles collection
   - Default: 'user' role
   - Prevent deletion of roles with assigned users

### Uniqueness Constraints

1. User Profile.firebaseUID: Unique across users collection
2. User Profile.email: Unique across users collection
3. RBAC Role.roleName: Unique across rbac_roles collection

### Validation Constraints

1. Email format: RFC 5322 standard
2. Name fields: 1-50 characters, alphabetic + spaces/hyphens/apostrophes
3. Role names: Lowercase, alphanumeric + underscore only
4. Status field: Enum validation ('active', 'suspended', 'deleted')
5. Operations: Enum validation ('read', 'write', 'list', 'delete')

---

## Performance Considerations

### Query Optimization

1. **Indexed queries**: firebaseUID (most common), email (occasional), role (admin operations)
2. **Projection**: Fetch only required fields (avoid fetching large metadata objects unnecessarily)
3. **Connection pooling**: Reuse MongoDB connections (minPoolSize: 2, maxPoolSize: 10)
4. **Batch operations**: Use MongoDB bulk operations for mass updates

### Caching Strategy (Future Enhancement)

- **RBAC role permissions**: Cache in Redis (TTL: 5 minutes) to reduce MongoDB reads
- **User profiles**: Cache frequently accessed profiles in Redis (TTL: 1 minute)
- **Session validation**: Firebase SDK caches validation results briefly

### Monitoring

- **Slow query log**: Enable MongoDB slow query logging (>100ms)
- **Index usage**: Monitor index hit rates via MongoDB Atlas
- **Connection pool**: Monitor active/idle connections

---

## Migration Strategy

### Phase 1: Initial Schema

1. Create users collection with schema validation
2. Create rbac_roles collection with schema validation
3. Create indexes: firebaseUID, email, roleName
4. Seed initial roles: admin, user, guest

### Future Schema Evolution

- Add fields to metadata object (no migration required, extensible design)
- Add new permissions to roles (update documents in rbac_roles)
- Add new roles (insert documents in rbac_roles)
- Add indexes for new query patterns (create index commands)

### Backward Compatibility

- Never remove required fields (deprecate and provide defaults)
- Add optional fields only (backward compatible)
- Use schema versioning if breaking changes required (field: schemaVersion)

---

## Summary

Data model documented with:
- ✅ 4 entities: User Account (Firebase), User Profile (MongoDB), Authentication Session, RBAC Role Configuration
- ✅ All fields with types, validation rules, defaults
- ✅ Relationships (1:1, N:1, 1:N) between entities
- ✅ State transitions for each entity
- ✅ Access patterns and query optimization
- ✅ MongoDB schema validation for users and rbac_roles collections
- ✅ Referential integrity and data integrity constraints
- ✅ Initial role seeding (admin, user, guest)

Ready to proceed to API contracts generation.
