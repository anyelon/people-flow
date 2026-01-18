# Auto-generated from CLAUDE.md refactor

# Accessibility (WCAG 2.2 AA) Skill

## Keyboard-Only Focus Styles

Use `:focus-visible` for keyboard-only focus indicators. Define consistent focus styles using Tailwind CSS that only appear during keyboard navigation (not mouse clicks).

## Every PR Checklist

- [ ] Keyboard operable
- [ ] Contrast: 4.5:1 text, 3:1 large/UI
- [ ] Dynamic changes: `aria-live`/`role="status|alert"`
- [ ] Forms: `<label>`, errors with `aria-invalid`+`aria-describedby`
- [ ] States: `aria-expanded`/`aria-selected`
- [ ] Semantic HTML over ARIA
- [ ] Skip links first
- [ ] Headings: No skipped levels
- [ ] Links: Context-independent
- [ ] Touch: 44×44px min

## Implementation Guidelines

**Impl**: `<label htmlFor>` required. Errors: `aria-invalid`+`aria-describedby`. ARIA only if no native HTML. Never `<div onClick>`. Test: kbd, Level Access, WebAIM, SR.
