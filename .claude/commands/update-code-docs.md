---
allowed-tools: Bash, Read, Write, Edit, Grep, Glob
description: Update ALL CODE DOCS based on commits and PRs from a date range
---

Update all code documentation (README.md, CLAUDE.md, and docs/ directory) based on commits and PRs from a specified date range. Uses intelligent PR analysis, surgical edits, and proactive size management.

**CRITICAL FILE SIZE LIMIT**: CLAUDE.md has a 40,000 character limit. You MUST monitor file size and prioritize essential information. Remove outdated or less relevant sections if approaching the limit. Organize technology specific configurations into .claude/skills/{skill_name}/.md to reduce size of the main Claude.md and leverage the best practice of Claude Skills.

**CRITICAL DATA PRESERVATION**: When condensing, you MUST preserve all critical information. Only remove verbosity, redundancy, and outdated examples. NEVER lose core patterns, principles, or recent learnings.

## Step 1: Gather Context

### 1.1 Ask User for Date Range

Ask the user:

1. **Start date** (required): Format YYYY-MM-DD (e.g., 2025-01-15)
2. **End date** (optional): Format YYYY-MM-DD. If not provided, use today's date.

### 1.2 Fetch All PRs with Full Context

**CRITICAL**: PR bodies are the most valuable source of documentation.

```bash
gh pr list --state merged --search "merged:>=START_DATE merged:<=END_DATE" --json number,title,body,mergedAt,url,author,files,labels --limit 200
```

For each PR, extract:

- **PR description/body**: Architecture decisions, implementation rationale, gotchas
- **Files changed**: Determines which docs need updating
- **Labels**: Helps categorize (feature, bug, docs, chore, etc.)

### 1.3 Fetch Commit History

Get commit messages for additional context:

```bash
git log --pretty=format:"%H|%ad|%an|%s|%b" --date=short --since="START_DATE" --until="END_DATE"
```

Group by conventional commit prefixes: `feat:`, `fix:`, `refactor:`, `test:`, `chore:`, `docs:`

## Step 2: Pre-Flight Check - CLAUDE.md Character Count

**BEFORE analyzing any PRs, check CLAUDE.md size:**

```bash
wc -m CLAUDE.md
```

Calculate headroom: `40000 - current_chars = available_chars`

**Size Status Categories:**

- **Healthy** (<30,000 chars): ~10,000+ chars available for additions
- **Warning** (30,000-35,000 chars): 5,000-10,000 chars available, be selective
- **Critical** (35,000-38,000 chars): <5,000 chars available, must condense first
- **Emergency** (>38,000 chars): MUST remove content before adding

**If in Critical or Emergency state:**

1. Immediately condense CLAUDE.md BEFORE analyzing PRs
2. Follow "Section Condensation Strategy" below
3. Recheck character count after condensing
4. Only proceed with additions if back to Healthy/Warning state

## Step 3: Analyze PRs and Map to Documentation

For each PR, create an analysis mapping:

### 3.1 PR Analysis Template

For each PR, determine:

```markdown
## PR #XX: [Title]

**Merged**: [Date]
**Files Changed**: [Count] files
**Author**: [Username]

### Key Learnings from PR Description

- [Extract architectural decisions]
- [Extract patterns established]
- [Extract gotchas discovered]
- [Extract testing strategies]

### File Change Analysis

- src/lib/: [X files] → Affects CLAUDE.md (patterns), ARCHITECTURE.md
- src/components/: [X files] → Affects CLAUDE.md (component patterns)
- .github/workflows/: [X files] → Affects CICD.md
- _.config._: [X files] → Affects ONBOARDING.md, CLAUDE.md
- src/app/: [X files] → Affects ARCHITECTURE.md, README.md
- \*spec.ts: [X files] → Affects TESTING.md, E2E_TESTING.md
- .claude/: [X files] → Affects CLAUDE_AI.md
- specs/: [X files] → Affects SPECS.md

### Documentation Impact Assessment

**Must Update:**

- [ ] CLAUDE.md - [specific section(s)]
- [ ] README.md - [specific section(s)]
- [ ] docs/ARCHITECTURE.md - [specific section(s)]
- [ ] docs/TESTING.md - [specific section(s)]
- [ ] docs/SPECS.md - [specific section(s)]
- [ ] Other: [specific files]

**Verification Needed:**

- [ ] Check if [component/file] exists at documented path
- [ ] Verify [example code] actually works
- [ ] Confirm [pattern] matches current implementation
```

### 3.2 Documentation File Mapping

**Automatic mapping based on changed files:**

| File Pattern              | Documentation to Update               |
| ------------------------- | ------------------------------------- |
| `src/lib/**/*.ts`         | CLAUDE.md (patterns), ARCHITECTURE.md |
| `src/components/**/*.tsx` | CLAUDE.md (component patterns)        |
| `src/app/**/*`            | ARCHITECTURE.md, README.md features   |
| `.github/workflows/**`    | CICD.md                               |
| `*.config.*` (root)       | ONBOARDING.md, CLAUDE.md              |
| `**/*.spec.ts`            | TESTING.md                            |
| `**/*.e2e-spec.ts`        | E2E_TESTING.md                        |
| `.claude/**`              | CLAUDE_AI.md                          |
| `middleware.ts`           | ARCHITECTURE.md, ONBOARDING.md        |
| `package.json`            | README.md (tech stack), ONBOARDING.md |
| `locales/**`              | README.md, ARCHITECTURE.md            |
| `specs/**`                | SPECS.md.                             |

### 3.3 Extract Documentation Content from PRs

**From PR descriptions, extract:**

1. **New Patterns** → CLAUDE.md
   - "We decided to use X pattern because..."
   - "The component structure follows..."
   - "For testing, we use..."

2. **Gotchas/Learnings** → CLAUDE.md (most valuable!)
   - "Be careful to..."
   - "We discovered that..."
   - "Important: make sure to..."

3. **Architecture Changes** → ARCHITECTURE.md
   - "Added new layer for..."
   - "Refactored data flow to..."
   - "Integration with..."

4. **Setup Changes** → ONBOARDING.md
   - "New environment variable..."
   - "Updated installation steps..."
   - "New prerequisite..."

5. **Feature Additions** → README.md
   - "Implemented pagination..."
   - "Added support for..."
   - "New integration with..."

5. **Feature Details** → SPECS.md
   - "Specification for feature..."
   - "Included users stories..."
   - "New features included..."

## Step 4: Section Condensation Strategy (if needed)

**When CLAUDE.md is >35,000 characters, condense BEFORE adding new content.**

**CRITICAL DATA PRESERVATION RULES:**

1. **NEVER remove core principles** - only remove verbosity around them
2. **NEVER lose recent learnings** - these are the most valuable
3. **NEVER delete patterns** - only condense their explanation
4. **PRESERVE all "what" and "why"** - only reduce "how to" examples
5. **Keep decision-making criteria** - remove illustrative examples
6. **Maintain all checklists** - these are actionable references

### Identify Sections to Condense

Read CLAUDE.md thoroughly and identify:

1. **Verbose Code Examples** (high reduction potential)
   - **PRESERVE**: The pattern being demonstrated
   - **REMOVE**: Multiple similar examples showing same pattern
   - **CONDENSE**: Extended code blocks to essential lines only
   - **TECHNIQUE**: Replace code block with bullet points describing the pattern

2. **Repetitive Guidelines** (medium reduction potential)
   - **PRESERVE**: The guideline itself
   - **REMOVE**: Multiple phrasings of same principle
   - **CONDENSE**: Merge overlapping bullet points
   - **TECHNIQUE**: Combine related points into single concise statement

3. **Tool-Specific Configs** (medium reduction potential)
   - **PRESERVE**: High-level guidelines and when to use
   - **MOVE**: Detailed configurations to ONBOARDING.md
   - **LINK**: Reference ONBOARDING.md for details
   - **TECHNIQUE**: Keep principles in CLAUDE.md, move mechanics elsewhere

4. **Historical Context** (low reduction potential - be careful!)
   - **PRESERVE**: Recent patterns (last 3-6 months)
   - **REMOVE**: Examples from deprecated patterns
   - **CHECK**: Verify pattern is still current before removing
   - **TECHNIQUE**: Remove only if pattern is truly obsolete

### Sections to NEVER Condense or Remove

**These are absolutely critical - preserve completely:**

- TDD Process (Red-Green-Refactor cycle)
- TypeScript strict mode requirements (`no any`, `no type assertions`, etc.)
- Testing Principles (behavior testing, no unit tests, 100% coverage)
- Core refactoring principles and checklist
- Commit and PR standards
- React component testing philosophy (E2E only)
- Functional programming principles
- Code structure rules (no nesting, early returns, etc.)

### Condensation Technique Examples

**Condensing Code Examples (PRESERVE THE PATTERN):**

Before (30 lines showing "no comments" pattern):

```typescript
// Avoid: Comments explaining what the code does
const calculateDiscount = (price: number, customer: Customer): number => {
  // Check if customer is premium
  if (customer.tier === 'premium') {
    // Apply 20% discount
    return price * 0.8;
  }
  return price * 0.9;
};

// Good: Self-documenting code
const PREMIUM_DISCOUNT = 0.8;
const isPremiumCustomer = (c: Customer) => c.tier === 'premium';
const calculateDiscount = (price: number, customer: Customer): number =>
  price * (isPremiumCustomer(customer) ? PREMIUM_DISCOUNT : 0.9);
```

After (condensed to 5 lines - PATTERN PRESERVED):

```markdown
**No Comments in Code**: Code should be self-documenting. Extract magic numbers to named constants, conditions to boolean functions, and use descriptive variable names.
```

**Condensing Guideline Lists (PRESERVE THE RULES):**

Before (9 bullets explaining options objects):

- Default to options objects for functions with 2+ parameters
- Destructure options at the start
- Single-parameter functions can use positional
- Makes it easier to add parameters later
- Named parameters are more readable
- Prevents parameter order mistakes
- Better TypeScript autocomplete
- Consider for future growth
- Easier testing with object literals

After (condensed to 2 lines - RULES PRESERVED):

```markdown
**Prefer Options Objects**: Default for 2+ parameters or optional parameters. Benefits: prevents mistakes, easier extension, better autocomplete. Single-parameter pure functions can use positional.
```

**VERIFICATION BEFORE REMOVING ANYTHING:**
Before removing or condensing any section:

1. Read the entire section carefully
2. Extract the core principle/pattern/rule
3. Verify this principle is preserved in condensed version
4. Check if principle exists elsewhere in docs
5. Only proceed if 100% certain no information loss

## Step 5: Update Documentation Files

**UPDATE ORDER (by priority):**

1. **CLAUDE.md** (if has available characters)
2. **README.md**
3. **docs/ARCHITECTURE.md**
4. **docs/TESTING.md** / **docs/E2E_TESTING.md**
5. **docs/ONBOARDING.md**
6. **docs/CICD.md**
7. **docs/CLAUDE_AI.md**
7. **docs/SPECS.md**
8. **App/Package READMEs**
9. **SPRINT_NOTES.md**

### 5.1 Update CLAUDE.md

**CRITICAL: Check character count before AND after each edit.**

```bash
wc -m CLAUDE.md
```

**For each edit to CLAUDE.md:**

1. **Identify exact section** to update (don't rewrite entire sections)
2. **Read the section thoroughly** to understand current content
3. **Craft surgical edit** that adds new information without removing existing
4. **Use Edit tool** with precise old_string/new_string
5. **Check character count** after edit
6. **If approaching limit**, stop and condense first

**Example Surgical Edit:**

Adding pagination to existing features list:

```markdown
Old:

- **Global Shell**: AEM-integrated header and footer across all pages
- **GraphQL Infrastructure**: Centralized base client with Result pattern for error handling

New:

- **Global Shell**: AEM-integrated header and footer across all pages
- **Pagination**: Load More functionality with optimized scroll behavior and skeleton states
- **GraphQL Infrastructure**: Centralized base client with Result pattern for error handling
```

**What NOT to do:**

- ❌ Rewrite entire sections unnecessarily
- ❌ Remove existing content to make room (condense verbose examples instead)
- ❌ Add new sections when existing section can be updated
- ❌ Copy-paste entire PR descriptions
- ❌ Add verbose examples when prose suffices
- ❌ Duplicate information that exists in other docs

**What to do:**

- ✅ Add one line to existing list
- ✅ Update existing example with new pattern
- ✅ Add brief note about gotcha in relevant section
- ✅ Extract core principle from verbose PR description
- ✅ Link to detailed docs for more info
- ✅ Preserve all existing critical information

### 5.2 Update README.md

Focus on user-facing changes:

**Sections to update:**

- **Key Features**: Add new capabilities (1 line each)
- **Technology Stack**: Update versions if changed
- **Quick Start**: Update commands if changed
- **Project Structure**: Add new directories/apps/packages

**Verification Required:**

- [ ] All file paths mentioned exist
- [ ] All commands can actually be run
- [ ] Version numbers are accurate
- [ ] Links to docs work

### 5.3 Update docs/ARCHITECTURE.md

**Add architectural changes:**

- New components or layers
- Data flow modifications
- Integration patterns
- System design changes

**Critical: Verify with actual code**

- Read component files mentioned in PR
- Check that directory structure matches documentation
- Verify examples would actually work

**Always verify before documenting:**

- Package/component exists at documented path
- Component exports match documented API
- Usage examples are accurate

### 5.4 Update docs/TESTING.md & docs/E2E_TESTING.md

**Add when PRs introduce:**

- New testing patterns
- Mock utilities or fixtures
- Test configuration changes
- Coverage improvements

**Verification steps:**

- Verify files exist at documented paths
- Check API matches documented examples
- Confirm patterns work as shown

### 5.5 Update Other Documentation

**docs/ONBOARDING.md:**

- Environment variable changes
- Setup process updates
- New prerequisites
- Troubleshooting additions

**docs/CICD.md:**

- Workflow changes
- Deployment modifications
- New automation

**docs/CLAUDE_AI.md:**

- New commands or agents
- AI workflow updates

**App/Package READMEs:**

- App-specific features
- Package API changes
- Usage examples

**SPRINT_NOTES.md:**

- User-facing changes only
- Follow existing sprint format
- Group by category

## Step 6: Verification Checklist

Before completing, verify EVERY documentation change:

### Code Verification

- [ ] **Read actual files** mentioned in documentation updates
- [ ] **Verify paths** exist (use `ls` or `Read` tool)
- [ ] **Test examples** would actually work (check imports, function signatures)
- [ ] **Check component APIs** match documented usage
- [ ] **Verify commands** can be executed

### Documentation Quality

- [ ] **CLAUDE.md under 40,000 characters** (CRITICAL)
- [ ] **No critical information lost** during condensation
- [ ] **No duplicate content** across files
- [ ] **Links work** between documentation files
- [ ] **Tone and style** match existing documentation
- [ ] **Code examples** use correct syntax
- [ ] **Tables** are properly formatted

### Accuracy

- [ ] **Technology versions** are current
- [ ] **File paths** are accurate
- [ ] **Commands** have correct syntax
- [ ] **Examples** reflect actual codebase patterns
- [ ] **No outdated information** left behind

### Data Preservation (if condensation occurred)

- [ ] **All TDD principles** preserved
- [ ] **All TypeScript rules** preserved
- [ ] **All testing patterns** preserved
- [ ] **All recent learnings** (last 6 months) preserved
- [ ] **All decision-making criteria** preserved
- [ ] **All checklists** preserved

### Completeness

- [ ] **All PRs** from date range considered
- [ ] **Key patterns** extracted from PR descriptions
- [ ] **Gotchas** documented from implementation learnings
- [ ] **Breaking changes** noted if any
- [ ] **Migration guides** added if needed

## Step 7: Generate Summary Report

After completing all updates, provide comprehensive summary:

```markdown
# Documentation Update Summary

**Date Range Analyzed**: [START_DATE] to [END_DATE]
**Execution Date**: [TODAY]

## Analysis Overview

- **PRs Analyzed**: X merged pull requests
- **Commits Reviewed**: Y commits
- **Documentation Files Updated**: Z files

## Character Limit Status

**CLAUDE.md**:

- Before: XX,XXX / 40,000 characters (XX%)
- After: XX,XXX / 40,000 characters (XX%)
- Change: [+/- XXX characters]
- Status: ✅ Healthy / ⚠️ Warning / 🚨 Critical

[If condensation occurred]
**Condensation Actions**:

- Removed XXX characters from [sections]
- Condensed [list specific areas]
- **Preserved**: All core TDD, TypeScript, and testing guidelines
- **Preserved**: All decision-making criteria and checklists
- **Preserved**: All recent learnings and patterns

## Files Updated

### 1. CLAUDE.md [if updated]

**Changes Made**:

- Added: [Pattern/guideline/example added]
- Updated: [Existing section modified]
- Condensed: [Sections condensed if any]
- **Data Preserved**: [List critical info that was preserved during condensation]

**Sections Modified**:

- [Section name]: [brief description of change]

### 2. README.md [if updated]

**Changes Made**:

- Key Features: Added [feature 1], [feature 2]
- Technology Stack: Updated [technology] to version X
- Project Structure: Added [new directory/package]

### 3. docs/ARCHITECTURE.md [if updated]

**Changes Made**:

- Added [new architectural component]
- Updated [data flow section]
- Documented [new pattern]

### 4. docs/SPECS.md [if updated]

**Changes Made**:

- Added [new specification]
- Updated [user stories]
- Documented [new feature details]

[Continue for all updated files...]

## Key Patterns Documented

1. **[Pattern Name]** (CLAUDE.md)
   - Description: [What it is]
   - Why: [Rationale from PR]
   - Example: [Brief example or reference]

## Gotchas and Learnings Added

1. **[Gotcha/Learning]** (CLAUDE.md)
   - Context: [What was discovered]
   - Prevention: [How to avoid]
   - Source: PR #XX

## Features Documented

1. **[Feature Name]** (README.md, ARCHITECTURE.md)
   - Description: [User-facing capability]
   - Implementation: [Technical approach]
   - Source: PR #XX

## Verification Performed

✅ All file paths verified to exist
✅ All code examples tested for correctness
✅ All commands verified executable
✅ All links checked and working
✅ CLAUDE.md under 40K character limit
✅ No critical information lost during updates
✅ No duplicate content across files
✅ Tone and style maintained

## PRs Analyzed

| PR # | Title   | Merged | Impact               |
| ---- | ------- | ------ | -------------------- |
| #XX  | [Title] | [Date] | [Which docs updated] |

## Recommendations

[Any suggestions for further documentation improvements]
[Areas that may need attention in future updates]
[Patterns that might benefit from more examples]

---

**Next Steps**: Review the changes, verify accuracy against actual codebase, and create a PR with these documentation updates.
```

## Common Pitfalls to Avoid

### ❌ Don't Do This

1. **Adding Without Verification**
   - Document components in wrong directories
   - Document functions that don't exist
   - **Fix**: Always read actual files before documenting

2. **Vague or Incomplete Examples**
   - Examples missing imports or context
   - **Fix**: Provide complete, runnable examples

3. **Over-Documenting Implementation**
   - Too much implementation detail in README
   - **Fix**: Keep README high-level, details in ARCHITECTURE.md

4. **Reactive Size Management**
   - Add content first, condense later when over limit
   - **Fix**: Check character count BEFORE making additions

5. **Losing Critical Information**
   - Remove principles to make room for new content
   - Remove recent learnings during condensation
   - **Fix**: Only condense verbosity, never remove substance

### ✅ Do This (Best Practices)

1. **Surgical Edits**
   - Use Edit tool to modify specific lines
   - Don't rewrite entire sections unnecessarily

2. **Verify Everything**
   - Read files before documenting them
   - Test examples before adding them
   - Check paths exist

3. **Extract Patterns, Not Content**
   - Don't copy PR descriptions verbatim
   - Extract the core principle or pattern
   - Write concisely

4. **Proactive Size Management**
   - Check CLAUDE.md size before adding
   - Condense verbose sections early
   - Prioritize recent, relevant content

5. **Preserve Critical Information**
   - Never remove principles during condensation
   - Preserve all recent learnings
   - Keep decision-making criteria intact
   - Maintain all checklists

6. **Cross-Reference**
   - Link between docs instead of duplicating
   - Point to detailed docs from README
   - Keep each doc focused on its purpose

## Emergency Procedures

### If CLAUDE.md Exceeds 40K During Update

1. **STOP immediately** - don't add more content
2. **Review last addition** - can it be more concise?
3. **Run condensation strategy** (Step 4) with data preservation
4. **Verify no critical info lost** during condensation
5. **Focus on essential additions only**
6. **Consider moving content** to other docs (ONBOARDING.md for configs)

### If Accuracy Issues Found During Verification

1. **Don't proceed** with inaccurate documentation
2. **Investigate** by reading actual code
3. **Correct** the documentation
4. **Note in summary** what was corrected and why

### If Too Many PRs to Process

1. **Prioritize by impact**:
   - Architecture changes (high priority)
   - New features (high priority)
   - Bug fixes with pattern changes (medium priority)
   - Chores and minor updates (low priority)

2. **Group similar PRs**:
   - Multiple PRs for same feature → Document once comprehensively
   - Related refactorings → Extract common pattern

3. **Focus on learnings**:
   - Document "why" not just "what"
   - Capture gotchas and patterns
   - Skip obvious changes

### If Losing Critical Information During Condensation

1. **STOP condensation immediately**
2. **Review what was removed** - is it truly non-critical?
3. **Restore any principles, patterns, or recent learnings** removed
4. **Target different sections** for condensation (examples, not principles)
5. **Consider moving to other docs** instead of removing

---

## Success Criteria

Documentation updates are successful when:

- ✅ All docs accurately reflect current codebase
- ✅ CLAUDE.md stays under 40K characters
- ✅ No critical information lost during any updates
- ✅ All recent patterns and gotchas captured from PRs
- ✅ No duplicate or contradictory information
- ✅ All examples work and can be copy-pasted
- ✅ All core principles preserved completely
