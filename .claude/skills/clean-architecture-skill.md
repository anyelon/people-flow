# Auto-generated from CLAUDE.md refactor

# Clean Architecture Skill

## Default to Clean Architecture

**Default to Clean Architecture** with strict separation of Domain, Application, and Infrastructure layers.

## Layer Responsibilities

**Domain Layer** (Core Business Logic):
- Pure business logic, entities, value objects
- No framework dependencies
- Example: `user.entity.ts`, `validator.ts`, `result.ts`

**Application Layer** (Use Cases):
- Orchestration, DTOs, facades
- Depends on Domain only
- Example: `user-facade.ts`, `user.dto.ts`

**Infrastructure Layer** (External Systems):
- Database, APIs, framework code
- Depends on Application/Domain via interfaces
- Example: `database-repository.ts`, `api-routes.ts`

```
src/
  domain/
    user/
      user.entity.ts           # Domain entities
      user-validator.ts        # Business rules
      user-repository.interface.ts  # Repository interface
  application/
    user/
      user-facade.ts            # Facade orchestration
      user.dto.ts              # Data transfer objects
  infrastructure/
    database/
      database-repository.ts  # Repository implementation
    http/
      api-routes.ts      # HTTP routes
```

## Core Principles

- **Dependency Rule**: Dependencies must point inward only (Infrastructure → Application → Domain)
- **Repository Pattern**: All data access must go through repository interfaces defined in Domain/Application
- **DTO Pattern**: Use separate DTOs for API requests/responses; never expose domain entities directly
- **SOLID Principles**: Adhere to all SOLID principles (e.g., SRP: one class/module for one responsibility)
- **Module Organization**: Group code by feature (`/src/features/user`, `/src/features/product`), not by type
