# PeopleFlow

A modern HR and talent management platform built with Next.js, React, Fastify, Firebase Authentication, and MongoDB in an Nx monorepo.

## Overview

PeopleFlow is a comprehensive platform for managing human resources, recruitment, and talent acquisition. The application consists of a marketing website, a feature-rich admin dashboard, and a RESTful API backend powered by Fastify with Firebase Authentication and MongoDB for user profiles and RBAC.

## Tech Stack

- **Frontend Framework**: Next.js 16 with App Router
- **Backend Framework**: Fastify (admin-api)
- **UI Library**: React 19
- **Language**: TypeScript 5.9 (strict mode)
- **Validation**: Zod (TypeScript-first schema validation)
- **Styling**: Tailwind CSS 3 with CSS variables
- **Component Library**: shadcn/ui (Radix UI-based)
- **Authentication**: Firebase Authentication with Admin SDK
- **Database**: MongoDB with native driver
- **Authorization**: Role-Based Access Control (RBAC)
- **API Documentation**: OpenAPI 3.1 with Scalar UI
- **Logging**: GCP Cloud Logging (production), Console (development)
- **Monorepo Tool**: Nx 22.3.3
- **Testing**: Jest (unit), Playwright (E2E), testcontainers (component)
- **Development Environment**: Docker Compose (MongoDB, Firebase Emulator)
- **Icons**: Lucide React
- **Build Tool**: Turbopack

## Project Structure

```
.
├── apps/
│   ├── web/                           # Marketing website (localhost:3000)
│   │   ├── src/
│   │   │   ├── app/                  # Next.js App Router pages
│   │   │   ├── components/           # Web-specific components
│   │   │   └── lib/                  # Business logic
│   │   ├── .env.sample               # Environment variable template
│   │   └── tailwind.config.js
│   │
│   ├── web-e2e/                      # E2E tests for web app
│   │
│   ├── admin/                         # Admin dashboard (localhost:3001)
│   │   ├── src/
│   │   │   ├── app/                  # Dashboard, profile, admin modules
│   │   │   ├── components/           # Admin-specific components
│   │   │   └── lib/                  # Auth, sample data, utilities
│   │   ├── .env.sample               # Environment variable template
│   │   └── tailwind.config.js
│   │
│   ├── admin-e2e/                    # E2E tests for admin app
│   │
│   ├── admin-api/                    # Fastify REST API (localhost:3002)
│   │   ├── src/
│   │   │   ├── domain/               # Domain value objects & entities
│   │   │   ├── infrastructure/       # MongoDB repos, Firebase, logging
│   │   │   ├── middlewares/          # Auth, RBAC, error handling
│   │   │   ├── routes/               # API endpoints
│   │   │   └── main.ts               # Application entry point
│   │   └── .env.sample               # Environment variable template
│   │
│   └── admin-api-component-tests/    # Component tests for admin-api
│       └── src/
│           ├── helpers/              # Test utilities, Docker setup
│           └── tests/                # Component test suites
│
├── libs/
│   ├── validation/                    # Shared validation library (Zod schemas)
│   │   └── src/
│   │       └── lib/schemas/          # Auth, user validation schemas
│   │
│   └── ui/                            # Shared UI component library
│       ├── src/
│       │   ├── components/           # Reusable components
│       │   │   ├── ui/               # shadcn/ui components
│       │   │   └── peopleflow-logo/
│       │   └── index.ts              # Library exports
│       └── tailwind.config.js
│
├── specs/                             # Feature specifications
│   └── 001-firebase-auth-flow/       # Firebase auth feature spec
│
├── docker-compose.yml                 # MongoDB and services config
├── start-dev.sh                       # Development startup script
├── CLAUDE.md                          # Development guidelines for AI
└── nx.json                            # Nx workspace configuration
```

## Applications

### Web (Marketing Site)

- **URL**: http://localhost:3000
- **Features**:
  - Landing page with hero section
  - Find Job and Find Talent pages
  - Responsive header with navigation
  - Theme toggle (light/dark mode)
  - Links to admin authentication

### Admin (Dashboard)

- **URL**: http://localhost:3001
- **Features**:
  - Firebase Authentication (signup/login/logout)
  - Protected routes with session validation
  - Role-Based Access Control (RBAC)
  - Dashboard with analytics widgets
  - User profile management (Personal, Professional, Preferences, Security)
  - Left navigation with 14 admin modules:
    - Dashboard
    - Admin Panel
    - Application Tracking
    - Candidate Pool
    - Enrollment
    - Invoices
    - Jobs
    - My Account
    - Pay
    - People
    - Recruiter Status
    - Skill Index
    - System
    - Team Dashboard

### Admin API (Backend)

- **URL**: http://localhost:3002
- **API Documentation**: http://localhost:3002/docs
- **Features**:
  - RESTful API built with Fastify
  - Firebase Admin SDK for session validation
  - MongoDB for user profiles and RBAC configuration
  - OpenAPI 3.1 specification with Scalar interactive UI
  - Domain-driven design with value objects
  - Authentication middleware
  - RBAC authorization middleware
  - Structured logging (Console for dev, GCP Cloud Logging for production)
  - Component tests with testcontainers

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Docker Desktop (for MongoDB and Firebase Emulator)
- Firebase CLI (optional, for Firebase operations)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd nx-nextjs-react-shadcn-mongodb

# Install dependencies
npm install

# Copy environment variables from samples
cp apps/web/.env.sample apps/web/.env.local
cp apps/admin/.env.sample apps/admin/.env.local
cp apps/admin-api/.env.sample apps/admin-api/.env.local

# Start Docker services (MongoDB)
npm run docker:up
```

### Development

**Quick Start (Recommended):**

```bash
# Start all apps with Docker (web, admin, admin-api, MongoDB)
npm run dev
# This runs ./start-dev.sh which starts MongoDB and all apps in parallel
```

**Individual Apps:**

```bash
# Start web app only (localhost:3000)
npm run dev:web

# Start admin app only (localhost:3001)
npm run dev:admin

# Start admin-api only (localhost:3002)
npm run dev:api

# Start all apps manually
npm run dev:all
```

**Docker Commands:**

```bash
# Start all Docker services (MongoDB, Mongo Express)
npm run docker:up

# Stop Docker services
npm run docker:down

# View Docker logs
npm run docker:logs

# MongoDB specific commands
npm run db:up        # Start MongoDB only
npm run db:logs      # View MongoDB logs
npm run db:shell     # Open MongoDB shell
npm run db:reset     # Reset MongoDB (deletes all data)
```

### Building

```bash
# Build web app
npx nx build web

# Build admin app
npx nx build admin

# Build all apps
npx nx run-many -t build
```

### Testing

**Three-tier testing strategy:**

```bash
# 1. Unit tests (fast, run in pre-commit)
npx nx test web
npx nx test admin
npx nx test admin-api

# 2. Component tests (medium, require Docker, run in CI/CD only)
npm run test:component
# or
npx nx test admin-api-component-tests

# 3. E2E tests (slower, require Playwright, run in CI/CD only)
npx nx e2e admin-e2e
npx nx e2e web-e2e

# Run all unit tests (excluding component and E2E)
npm test
```

**Pre-commit hooks:**

- ✅ Unit tests only (fast feedback <2min)
- ✅ Linting, TypeScript checking, secret detection
- ❌ Component and E2E tests excluded (run in CI/CD)

**CI/CD pipeline (3 parallel jobs):**

- ✅ **Unit Tests** - Fast, affected projects only
- ✅ **Component Tests** - Infrastructure integration with Docker
- ✅ **E2E Tests** - Full user journeys with Playwright

**When CI/CD runs:**

- ✅ On pull requests to main (tests changes before merge)
- ✅ On pushes to feature branches (continuous validation)
- ❌ NOT on push to main after PR merge (avoids duplicate runs)

**Benefits of separate jobs:**

- Run in parallel for faster feedback
- Independent pass/fail status for each test type
- Clear visibility in GitHub Actions UI

See [docs/TESTING.md](docs/TESTING.md) for detailed testing documentation.

### Linting & Formatting

```bash
# Lint code
npx nx lint web
npx nx lint admin

# Format code with Prettier
npx nx format:write

# Check formatting
npx nx format:check
```

## Authentication

The platform uses **Firebase Authentication** with session cookies shared across all applications (web, admin, admin-api).

### User Registration

Navigate to http://localhost:3001/signup and create a new account with:

- **First Name**: Alphabetic characters, spaces, hyphens, apostrophes (1-50 chars) - validated with Zod
- **Last Name**: Alphabetic characters, spaces, hyphens, apostrophes (1-50 chars) - validated with Zod
- **Email**: Valid email address (normalized to lowercase) - validated with Zod
- **Password**: Minimum 8 characters with uppercase, lowercase, number, and special character (FR-004) - validated with Zod

Upon successful registration:

- Account created in Firebase Authentication
- User profile created in MongoDB with RBAC role (default: 'user')
- Automatically signed in with session cookie
- Event logged to console (dev) or GCP Cloud Logging (production)

### Sign In

Navigate to http://localhost:3001/login with your registered credentials.

- Firebase validates authentication
- Session cookie created and shared across applications
- MongoDB profile loaded with RBAC permissions
- Successful login event logged

### Sign Out

Click the sign-out button from any application (web or admin).

- Firebase session cookie revoked across all apps
- Cannot access protected resources until re-authentication
- Sign-out event logged with session duration

### Session Management

- **Session cookies** managed by Firebase Admin SDK
- **Domain**: `localhost` (shared across ports 3000, 3001, 3002)
- **Validation**: Both frontend (Next.js middleware) and backend (Fastify middleware)
- **RBAC**: Permissions loaded from MongoDB based on user role

## Color Theme

The application uses a vibrant orange and black color scheme:

- **Primary**: Vibrant orange (HSL: 24, 95%, 53%)
- **Accent**: Medium orange
- **Background**: Dynamic (light/dark mode)

Colors are defined using CSS variables in `apps/*/src/app/global.css` and can be easily customized.

## Shared Libraries

### Validation Library

All validation schemas are centralized in `libs/validation` using Zod for TypeScript-first validation:

```typescript
import { emailSchema, passwordSchema, signUpFormSchema, signInFormSchema } from '@my-workspace/validation';

// Use schemas for validation
const result = signUpFormSchema.safeParse(formData);

// Infer TypeScript types from schemas
type SignUpInput = z.infer<typeof signUpFormSchema>;
```

**NON-NEGOTIABLE**: All validation must be in the shared library, never in individual apps.

### UI Component Library

Reusable components are located in `libs/ui` and can be imported across apps:

```typescript
import { Button, Card, Input, PeopleFlowLogo } from '@my-workspace/ui';
```

### Adding shadcn/ui Components

```bash
# Add a new shadcn/ui component
npx shadcn@latest add [component-name]

# Components are added to libs/ui/src/components/ui/
```

## API Documentation

The admin-api provides interactive API documentation powered by **Scalar**:

- **URL**: http://localhost:3002/docs
- **Format**: OpenAPI 3.1 specification
- **Features**:
  - Beautiful dark-mode UI
  - Interactive "Try It" functionality for all endpoints
  - Auto-generated from Fastify route schemas
  - Request/response examples
  - Authentication testing

### API Endpoints

The API follows RESTful conventions with the following main routes:

- `/api/auth/*` - Authentication endpoints (signup, signin, signout)
- `/api/users/*` - User profile management
- `/api/rbac/*` - Role and permission management (admin only)

All endpoints require Firebase session cookie authentication except for public auth endpoints.

## Workspace Commands

```bash
# Show project details
npx nx show project web

# Visualize project graph
npx nx graph

# List all plugins
npx nx list

# Run affected tests (only changed projects)
npx nx affected:test

# Generate new Next.js app
npx nx g @nx/next:app <app-name>

# Generate new React library
npx nx g @nx/react:lib <library-name>
```

## Project Features

**Architecture:**

- ✅ Monorepo architecture with Nx 22.3.3
- ✅ Three applications: web (Next.js), admin (Next.js), admin-api (Fastify)
- ✅ Shared validation library (Zod) - NON-NEGOTIABLE centralized validation
- ✅ Shared UI component library
- ✅ Domain-driven design with value objects
- ✅ Clean architecture layers (domain/infrastructure/routes)

**Authentication & Authorization:**

- ✅ Firebase Authentication with Admin SDK
- ✅ Session cookies shared across applications
- ✅ Role-Based Access Control (RBAC)
- ✅ Protected routes and API endpoints
- ✅ MongoDB user profiles with RBAC configuration

**API & Documentation:**

- ✅ RESTful API with Fastify
- ✅ OpenAPI 3.1 specification with Scalar UI
- ✅ Auto-generated API docs from route schemas
- ✅ Interactive API testing interface

**Database & Infrastructure:**

- ✅ MongoDB with native driver
- ✅ Docker Compose for local development
- ✅ Firebase Emulator Suite support
- ✅ Structured logging (Console/GCP Cloud Logging)

**Frontend:**

- ✅ Next.js 16 with App Router
- ✅ React 19
- ✅ TypeScript strict mode
- ✅ Tailwind CSS with custom theme
- ✅ shadcn/ui component library
- ✅ Responsive design
- ✅ Dark mode support

**Testing:**

- ✅ Jest for unit tests
- ✅ Playwright for E2E tests
- ✅ testcontainers for component tests
- ✅ Test-Driven Development (TDD) workflow

**Developer Experience:**

- ✅ Single command startup (./start-dev.sh)
- ✅ Environment variable templates
- ✅ VSCode debug configurations
- ✅ ESLint + Prettier
- ✅ GitHub Actions CI/CD
- ✅ Dependabot for dependency updates

## Development Guidelines

For detailed development guidelines, coding standards, and best practices, see [CLAUDE.md](./CLAUDE.md).

Key principles:

- Test-Driven Development (TDD)
- TypeScript strict mode (no `any` types)
- Functional programming patterns
- Clean Architecture
- WCAG 2.2 AA accessibility compliance
- Component-based design

## Contributing

1. Follow the guidelines in [CLAUDE.md](./CLAUDE.md)
2. Write tests for all new features
3. Ensure all tests pass before submitting
4. Use conventional commit messages
5. Keep PRs focused and small

## License

Proprietary - All rights reserved

## Support

For issues or questions, please contact the development team.
