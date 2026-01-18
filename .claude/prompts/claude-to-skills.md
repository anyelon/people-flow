Refactor my CLAUDE.md file into a modular skill-based architecture.

## Task
1. Read the current CLAUDE.md file
2. Analyze and categorize the content by technology/domain
3. Create the following structure:

CLAUDE.md              # Root file (keep minimal)
.claude/
└── skills/
└── [tech-specific].md # One file per technology

## Root CLAUDE.md should contain ONLY:
- Project name and brief description
- High-level architecture overview
- Universal conventions (git workflow, PR standards, naming conventions)
- Team/org-specific rules that apply everywhere
- A 'Skills Reference' section listing available skill files

## Each skill file should:
- Have a clear header with the technology name
- Include only rules specific to that technology
- Be self-contained (no dependencies on other skill files)
- Stay under 300 lines if possible

## Process:
1. First, show me what categories you identified and what content goes where
2. Wait for my approval before creating files
3. Create the .claude/skills/ directory if it doesn't exist
4. Generate each skill file
5. Rewrite the root CLAUDE.md with references to skills

## Important:
- Do NOT delete any rules, just reorganize them
- Preserve the original intent and wording of each rule
- If a rule applies to multiple technologies, keep it in root CLAUDE.md
- Add a comment at the top of each skill file: '# Auto-generated from CLAUDE.md refactor'

Start by reading CLAUDE.md and showing me the proposed breakdown."