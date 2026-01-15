# PeopleFlow

A modern HR and talent management platform built with Next.js, React, and MongoDB in an Nx monorepo.

## Overview

PeopleFlow is a comprehensive platform for managing human resources, recruitment, and talent acquisition. The application consists of a marketing website and a feature-rich admin dashboard for managing users, jobs, candidates, and analytics.

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **UI Library**: React 19
- **Language**: TypeScript 5.9 (strict mode)
- **Styling**: Tailwind CSS 3 with CSS variables
- **Component Library**: shadcn/ui (Radix UI-based)
- **Monorepo Tool**: Nx 22.3.3
- **Testing**: Jest (unit), Playwright (E2E)
- **Icons**: Lucide React
- **Build Tool**: Turbopack

## Project Structure

```
.
├── apps/
│   ├── web/                    # Marketing website (localhost:3000)
│   │   ├── src/
│   │   │   ├── app/           # Next.js App Router pages
│   │   │   ├── components/    # Web-specific components
│   │   │   └── lib/           # Business logic
│   │   └── tailwind.config.js
│   │
│   ├── web-e2e/               # E2E tests for web app
│   │
│   ├── admin/                  # Admin dashboard (localhost:3001)
│   │   ├── src/
│   │   │   ├── app/           # Dashboard, profile, admin modules
│   │   │   ├── components/    # Admin-specific components
│   │   │   └── lib/           # Auth, sample data, utilities
│   │   └── tailwind.config.js
│   │
│   └── admin-e2e/             # E2E tests for admin app
│
├── libs/
│   └── ui/                     # Shared UI component library
│       ├── src/
│       │   ├── components/    # Reusable components
│       │   │   ├── ui/        # shadcn/ui components
│       │   │   └── peopleflow-logo/
│       │   └── index.ts       # Library exports
│       └── tailwind.config.js
│
├── CLAUDE.md                   # Development guidelines for AI assistance
└── nx.json                     # Nx workspace configuration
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
  - Authentication (signup/login with localStorage)
  - Protected routes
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

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Or with yarn
yarn install
```

### Development

```bash
# Start web app (localhost:3000)
npx nx dev web

# Start admin app (localhost:3001)
npx nx dev admin

# Start both apps simultaneously
npx nx run-many -t dev -p web admin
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

```bash
# Run unit tests
npx nx test web
npx nx test admin

# Run E2E tests
npx nx e2e web-e2e
npx nx e2e admin-e2e

# Run all tests
npx nx run-many -t test
```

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

The admin app uses localStorage-based authentication for demonstration purposes.

**Test Account:**
- Email: `admin@peopleflow.com`
- Password: `admin123`

**Signup:**
- Navigate to http://localhost:3001/signup
- Create a new account with:
  - First and last name
  - Valid email address
  - Password (minimum 6 characters)

**Login:**
- Navigate to http://localhost:3001/login
- Use test account or your created account

## Color Theme

The application uses a vibrant orange and black color scheme:
- **Primary**: Vibrant orange (HSL: 24, 95%, 53%)
- **Accent**: Medium orange
- **Background**: Dynamic (light/dark mode)

Colors are defined using CSS variables in `apps/*/src/app/global.css` and can be easily customized.

## Shared Component Library

Reusable components are located in `libs/ui` and can be imported across apps:

```typescript
import {
  Button,
  Card,
  Input,
  PeopleFlowLogo
} from '@my-workspace/ui';
```

### Adding shadcn/ui Components

```bash
# Add a new shadcn/ui component
npx shadcn@latest add [component-name]

# Components are added to libs/ui/src/components/ui/
```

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

- ✅ Monorepo architecture with Nx
- ✅ Two Next.js applications (web + admin)
- ✅ Shared component library
- ✅ TypeScript strict mode
- ✅ Tailwind CSS with custom theme
- ✅ shadcn/ui component library
- ✅ Authentication system
- ✅ Protected routes
- ✅ Responsive design
- ✅ Dark mode support
- ✅ E2E testing with Playwright
- ✅ Unit testing with Jest
- ✅ ESLint + Prettier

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
