# Auto-generated from CLAUDE.md refactor

# Security Skill

## Input Validation

- **Never trust input** - validate all incoming data (payloads, queries, parameters)
- **Use prepared statements/parameterized queries** for all database operations to prevent injection attacks
- **Sanitize all user input** before rendering (XSS prevention)

```typescript
// ✅ Good: Validate input with Zod or similar
import { z } from 'zod';

const UserSchema = z.object({
  email: z.string().email(),
  age: z.number().min(0).max(120),
  name: z.string().min(1).max(100),
});

const validatedData = UserSchema.parse(input);
```

## Secrets Management

- **All secrets must be accessed via environment variables**
- **Hardcoding secrets is forbidden**
- Never commit `.env` files to version control

```typescript
// ❌ Bad: Hardcoded secret
const apiKey = 'sk_live_abc123';

// ✅ Good: Environment variable
const apiKey = process.env.API_KEY;
if (!apiKey) {
  throw new Error('API_KEY environment variable is required');
}
```

## API Security

- **Authorization**: Always check permissions at the service or controller layer before execution
- **CORS**: Configure CORS explicitly; **never use wildcard (`*`) in production**
- **CSRF Protection**: Implement CSRF tokens for state-changing operations
- **Content Security Policy**: Define strict CSP headers
- **Never expose stack traces** in production API responses

## Dependency Security

- Run `npm audit` regularly
- Address high/critical vulnerabilities immediately
- Database users should have **least privilege** permissions
