# Accessibility Testing

## Overview

The PeopleFlow admin application includes comprehensive automated accessibility testing using axe-core to ensure WCAG 2.2 AA compliance. All key user interfaces are tested for accessibility violations.

## Testing Infrastructure

### Tools

- **@axe-core/playwright**: Playwright integration for axe-core accessibility testing
- **axe-core**: Industry-standard accessibility testing engine
- **WCAG Standards**: Tests against WCAG 2.1 AA and WCAG 2.2 AA criteria

### Test Coverage

#### Public Pages

- **Login page**: Email/password authentication form
- **Signup page**: New user registration form with validation

#### Authenticated Pages

- **Dashboard**: Main application landing page
- **Profile page**: User profile management with editable fields
- **RBAC page**: Role-based access control management interface
- **RBAC modal**: Create new role form (modal dialog)

#### Mobile Experience

- **Mobile navigation**: Responsive menu with hamburger toggle
- **Mobile viewports**: Tested at 375x667 (mobile) resolution

#### Error States

- **Form validation errors**: Tests error messages and invalid field states
- **Empty form submission**: HTML5 and custom validation error handling

#### Keyboard Navigation

- **Tab order**: Sequential focus navigation through interactive elements
- **Focus management**: Modal focus trap and initial focus on first input
- **Keyboard shortcuts**: Escape key to close modals and menus
- **Focus indicators**: Visual indication of currently focused element

## Running Accessibility Tests

### Run all accessibility tests

```bash
npx nx e2e @my-workspace/admin-e2e --grep="Accessibility"
```

### Run specific test suite

```bash
# Public pages only
npx nx e2e @my-workspace/admin-e2e --grep="Accessibility - Public Pages"

# Authenticated pages only
npx nx e2e @my-workspace/admin-e2e --grep="Accessibility - Authenticated Pages"

# Keyboard navigation tests
npx nx e2e @my-workspace/admin-e2e --grep="Accessibility - Keyboard Navigation"
```

### Prerequisites

Before running tests, ensure the following services are running:

1. MongoDB (via Docker Compose or local instance)
2. Firebase Auth Emulator (via Docker Compose)
3. Admin API (port 3001)
4. Admin app (port 3002)

Quick start all services:

```bash
./start-dev.sh
```

## Accessibility Features Implemented

### ARIA Attributes

- **aria-label**: Descriptive labels for icon-only buttons
- **aria-labelledby**: Associating form elements with their labels
- **aria-describedby**: Connecting inputs to error messages and hints
- **aria-invalid**: Indicating invalid form fields
- **aria-busy**: Loading states for async operations
- **aria-live**: Dynamic content updates for screen readers
- **role="alert"**: Error message announcements
- **role="dialog"**: Modal dialog semantics
- **aria-modal**: Modal dialog behavior

### Keyboard Navigation

- **Tab order**: Logical sequential navigation
- **Focus management**: Auto-focus first input in modals
- **Focus trap**: Tab cycling within modal dialogs
- **Escape key**: Close modals and menus
- **Enter key**: Submit forms
- **Space key**: Toggle checkboxes

### Semantic HTML

- `<form>` elements with proper labels
- `<button>` elements (not clickable divs)
- `<input>` with type attributes
- `<label>` associated with inputs via htmlFor
- `<nav>` for navigation menus
- `<main>` for primary content

### Visual Design

- **Color contrast**: All text meets WCAG 2.2 AA contrast ratios
- **Focus indicators**: Visible focus outlines on interactive elements
- **Error states**: Clear visual indication of validation errors
- **Loading states**: Visual feedback for async operations

## Common Violations and Fixes

### Color Contrast Issues

**Issue**: Text color doesn't meet 4.5:1 contrast ratio
**Fix**: Use Tailwind's contrast-safe color combinations

```tsx
// ❌ Bad - low contrast
<p className="text-gray-400 bg-gray-100">Low contrast text</p>

// ✅ Good - sufficient contrast
<p className="text-gray-700 bg-gray-100">High contrast text</p>
```

### Missing Form Labels

**Issue**: Input without associated label
**Fix**: Always use Label component with htmlFor

```tsx
// ❌ Bad - no label
<input id="email" type="email" />

// ✅ Good - proper label
<Label htmlFor="email">Email</Label>
<Input id="email" type="email" />
```

### Keyboard Navigation Issues

**Issue**: Clickable element not keyboard accessible
**Fix**: Use semantic button, not div with onClick

```tsx
// ❌ Bad - not keyboard accessible
<div onClick={handleClick}>Click me</div>

// ✅ Good - keyboard accessible
<button onClick={handleClick}>Click me</button>
```

### Missing ARIA Attributes

**Issue**: Error message not announced to screen readers
**Fix**: Use role="alert" and aria-live

```tsx
// ❌ Bad - no accessibility
<div className="error">{error}</div>

// ✅ Good - screen reader accessible
<div role="alert" aria-live="polite" className="error">
  {error}
</div>
```

## WCAG 2.2 AA Success Criteria

The application meets the following WCAG 2.2 AA criteria:

### Perceivable

- ✅ **1.4.3 Contrast (Minimum)**: 4.5:1 contrast ratio for normal text
- ✅ **1.4.11 Non-text Contrast**: 3:1 contrast for UI components
- ✅ **2.5.8 Target Size (Minimum)**: Interactive elements at least 24x24px

### Operable

- ✅ **2.1.1 Keyboard**: All functionality available via keyboard
- ✅ **2.1.2 No Keyboard Trap**: Focus can move away from all components
- ✅ **2.4.3 Focus Order**: Tab order is logical and sequential
- ✅ **2.4.7 Focus Visible**: Keyboard focus indicator is visible
- ✅ **2.5.3 Label in Name**: Button text matches accessible name

### Understandable

- ✅ **3.3.1 Error Identification**: Errors are identified in text
- ✅ **3.3.2 Labels or Instructions**: Form inputs have labels
- ✅ **3.3.3 Error Suggestion**: Error messages provide correction hints
- ✅ **4.1.3 Status Messages**: Status updates announced to screen readers

### Robust

- ✅ **4.1.1 Parsing**: Valid HTML structure
- ✅ **4.1.2 Name, Role, Value**: All UI components have proper semantics

## Continuous Monitoring

Accessibility tests run automatically in CI/CD pipeline:

- On every pull request
- Before merging to main branch
- On deployment to staging/production

### CI Configuration

```yaml
- name: E2E Accessibility Tests
  run: npx nx e2e @my-workspace/admin-e2e --grep="Accessibility"
```

## Manual Testing Checklist

In addition to automated testing, perform manual testing with:

- **Screen readers**: NVDA (Windows), JAWS (Windows), VoiceOver (macOS/iOS)
- **Keyboard only**: Navigate entire application without mouse
- **Browser zoom**: Test at 200% zoom level
- **Color blindness**: Use ChromeLens extension to simulate color blindness
- **Mobile devices**: Test on real iOS and Android devices

## Resources

- [WCAG 2.2 Guidelines](https://www.w3.org/WAI/WCAG22/quickref/)
- [axe-core Documentation](https://github.com/dequelabs/axe-core)
- [Playwright Accessibility Testing](https://playwright.dev/docs/accessibility-testing)
- [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/)
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)

## Support

For accessibility questions or issues:

1. Review this documentation
2. Check axe-core violation details
3. Consult WCAG 2.2 guidelines
4. Reach out to the development team
