---
allowed-tools: Bash, Read, Grep
description: Generate conventional commit message from staged changes and commit as user
---

Automatically generates a comprehensive, human-readable commit message from staged changes following conventional commits format, then commits the changes as the user (not Claude).

## Usage

```bash
# Commit all staged changes with auto-generated message
/commit
```

**No user input required** - the command analyzes staged changes and generates an appropriate commit message automatically.

## How It Works

1. **Reads staged changes** - Analyzes `git diff --cached`
2. **Determines commit type** - Based on files changed (feat/fix/refactor/test/docs/chore)
3. **Generates message** - Short, descriptive, human-readable conventional commit
4. **Commits as user** - Uses git commit (not Claude's co-authored format)

## Step 1: Check for Staged Changes

```bash
# Check if there are staged changes
git diff --cached --name-only
```

**If no staged changes:**

```
⚠️ No staged changes to commit.

Stage files first using:
  git add <files>

Then run /commit again.
```

- Exit without committing
- **NEVER run git add automatically**

## Step 2: Analyze Staged Changes

```bash
# Get detailed diff of staged changes
git diff --cached --stat
git diff --cached
```

**Extract information:**

- Files changed (paths and names)
- Lines added/removed
- Type of changes (new files, modifications, deletions)
- Content of changes (what actually changed)

## Step 3: Determine Commit Type

**Based on files changed, determine the primary type:**

| File Pattern              | Commit Type | Description               |
| ------------------------- | ----------- | ------------------------- |
| `**/*.spec.ts`            | `test`      | Test files                |
| `**/*.e2e-spec.ts`        | `test`      | E2E test files            |
| `**/README.md`            | `docs`      | Documentation             |
| `docs/**`                 | `docs`      | Documentation             |
| `*.md` (root)             | `docs`      | Documentation             |
| `.github/workflows/**`    | `chore`     | CI/CD changes             |
| `*.config.*`              | `chore`     | Configuration             |
| `package.json`            | `chore`     | Dependencies              |
| `package-lock.json`       | `chore`     | Lockfile                  |
| New files in `src/`       | `feat`      | New feature/component     |
| `src/**/*.css.ts`         | `feat`      | Styling (usually feature) |
| Bug fix keywords in diff  | `fix`       | Bug fixes                 |
| Refactor keywords in diff | `refactor`  | Code improvements         |
| Performance keywords      | `perf`      | Performance improvements  |
| Breaking changes          | `feat!`     | Breaking change           |

**Multiple types present:**

- Choose the most significant type (feat > fix > refactor > test > docs > chore)
- If equal significance, choose the one with most files changed

**Keywords to detect in diff:**

- Bug fix: `fix`, `bug`, `issue`, `error`, `correct`
- Refactor: `refactor`, `extract`, `rename`, `reorganize`, `simplify`
- Performance: `performance`, `optimize`, `cache`, `lazy`, `memoize`
- Breaking: `BREAKING`, `breaking change`

## Step 4: Generate Commit Message

**Format:**

```
<type>: <short description>

<detailed description of changes>
- List key changes
- Mention affected components
- Note any important details
```

**Title line (first line):**

1. **Start with verb** - lowercase, present tense (add, update, fix, remove, refactor)
2. **Be specific** - mention component/feature name if applicable
3. **Keep concise** - under 72 characters
4. **Human readable** - avoid technical jargon when possible

**Body (subsequent lines after blank line):**

1. **List key changes** - bullet points for each significant change
2. **Mention components** - which parts of the codebase were affected
3. **Be descriptive but concise** - enough detail to understand what changed
4. **Human readable** - focus on what changed, not implementation details

**Examples:**

```
feat: add mobile filter drawer with sticky footer

- Implement MobileFilterDrawer component with full-screen overlay
- Add sticky header with close button and title
- Add sticky footer with Reset and Apply buttons
- Integrate with existing FilterBar component
```

```
fix: correct currency formatting in pricing display

- Fix decimal places for EUR and GBP currencies
- Update format-price utility to handle regional differences
- Add test cases for all supported currencies
```

```
refactor: extract validation logic from payment processor

- Move validation functions to separate payment-validator module
- Simplify payment processor by removing inline validation
- Update tests to cover extracted validator independently
```

**Component name extraction:**

- From file paths: `src/components/FilterDrawer/` → "FilterDrawer"
- From file names: `payment-validator.ts` → "payment validation"
- Multiple components: use most significant or group name

## Step 5: Commit as User

**CRITICAL:** Commit as the user, NOT with Claude co-authorship.

Use heredoc format for multi-line commit messages:

```bash
git commit -m "$(cat <<'EOF'
feat: add mobile filter drawer with sticky footer

- Implement MobileFilterDrawer component with full-screen overlay
- Add sticky header with close button and title
- Add sticky footer with Reset and Apply buttons
- Integrate with existing FilterBar component
EOF
)"
```

**Format requirements:**

- ✅ Title on first line (under 72 chars)
- ✅ Blank line after title
- ✅ Body with bullet points describing changes
- ✅ Use heredoc `$(cat <<'EOF' ... EOF)` for multi-line messages
- ✅ Commit appears as if user wrote it manually

**DO NOT:**

- ❌ Add "Generated with Claude Code" footer
- ❌ Add "Co-Authored-By: Claude" trailer
- ❌ Add any Claude attribution
- ❌ Use `-m` flag multiple times (use heredoc instead)

## Step 6: Output Summary

After successful commit:

```markdown
✅ Committed successfully!

**Type:** feat
**Message:** add mobile filter drawer with sticky footer

**Files changed:** 5 files (+234, -12)

- src/components/MobileFilterDrawer/index.tsx
- src/components/MobileFilterDrawer/MobileFilterDrawer.css.ts
- src/components/FilterBar/index.tsx
- src/app/[market]/[lang]/cruises/page.tsx
- src/**tests**/fixtures.ts

**View commit:** `git show HEAD`
```

## Error Handling

**No staged changes:**

```
⚠️ No staged changes to commit.

Stage files first using:
  git add <files>

Then run /commit again.
```

**Commit fails:**

```
❌ Commit failed

Error: [git error message]

Please check:
- Are there pre-commit hooks failing?
- Is the repository in a valid state?
- Run `git status` to see current state
```

## Guidelines

**Message Quality:**

- ✅ Title under 72 chars
- ✅ Present tense, imperative mood
- ✅ Lowercase after colon in title
- ✅ No period at end of title
- ✅ Blank line between title and body
- ✅ Body with bullet points listing changes
- ✅ Specific component/feature mentioned

**Type Selection Priority:**

1. `feat` - New functionality (components, features, capabilities)
2. `fix` - Bug fixes or corrections
3. `refactor` - Code improvements without behavior change
4. `perf` - Performance improvements
5. `test` - Adding or updating tests
6. `docs` - Documentation changes
7. `chore` - Build, dependencies, configuration

**Scope (optional):**

- Generally omit scope unless very clear (e.g., `feat(api):` or `fix(auth):`)
- Default to no scope - keep messages simpler

## Examples

### Example 1: New Feature

**Staged files:**

```
src/components/SelectedFilters/index.tsx
src/components/SelectedFilters/SelectedFilters.css.ts
src/hooks/useHorizontalScroll.ts
```

**Generated commit:**

```
feat: add SelectedFilters component with horizontal scrolling

- Implement SelectedFilters component with chip display
- Add useHorizontalScroll hook for scroll behavior
- Style chips with vanilla-extract
- Integrate with filter state management
```

### Example 2: Bug Fix

**Staged files:**

```
src/lib/currency/format-price.ts
src/lib/currency/format-price.spec.ts
```

**Diff shows:** Fixed decimal places for certain currencies

**Generated commit:**

```
fix: correct decimal places in currency formatting

- Fix EUR and GBP to show 2 decimal places
- Fix JPY to show 0 decimal places
- Add test cases for all currency formats
```

### Example 3: Refactoring

**Staged files:**

```
src/components/FilterBar/utils.ts
src/components/FilterBar/validation.ts
src/components/FilterBar/index.tsx
```

**Diff shows:** Extracted validation into separate file

**Generated commit:**

```
refactor: extract filter validation logic

- Move validation functions to separate validation.ts module
- Simplify FilterBar component by removing inline validation
- Update imports in FilterBar to use new validation module
```

### Example 4: Tests

**Staged files:**

```
src/lib/validation/payment-validator.spec.ts
```

**Generated commit:**

```
test: add edge cases for payment validation

- Add tests for negative amounts
- Add tests for amounts exceeding maximum
- Add tests for zero amount edge case
```

### Example 5: Documentation

**Staged files:**

```
docs/TESTING.md
docs/E2E_TESTING.md
```

**Generated commit:**

```
docs: update testing guides with Playwright patterns

- Add Page Object Model examples
- Document mock server usage
- Update E2E best practices section
```

### Example 6: Configuration

**Staged files:**

```
package.json
package-lock.yaml
```

**Diff shows:** Updated Next.js dependency

**Generated commit:**

```
chore: update Next.js to 15.5.4

- Update Next.js from 15.5.0 to 15.5.4
- Update npm lockfile package-lock.yaml
```

### Example 7: Mixed Changes

**Staged files:**

```
src/components/CruiseCard/index.tsx (new feature)
src/components/Button/index.tsx (small update)
src/lib/utils/format-date.ts (bug fix)
src/lib/utils/format-date.spec.ts (test)
```

**Analysis:** Most significant is new CruiseCard component

**Generated commit:**

```
feat: implement CruiseCard component

- Add CruiseCard component with image and details
- Fix date formatting in format-date utility
- Update Button component styling
- Add tests for date formatting edge cases
```

## Success Criteria

A good commit:

- ✅ Follows conventional commits format
- ✅ Title on first line (under 72 chars)
- ✅ Blank line after title
- ✅ Body with bullet points describing changes
- ✅ Describes what changed, not how
- ✅ Mentions specific component/feature when applicable
- ✅ Uses correct type (feat/fix/refactor/etc.)
- ✅ Committed as user (no Claude attribution)
- ✅ Human readable and informative
