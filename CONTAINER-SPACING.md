# Container Spacing Strategy

This document explains the global container spacing system used across all pages in the application.

## Problem Solved

Content was too close to browser edges on both mobile and desktop, creating a cramped user experience. Modern landing pages use responsive container padding that adapts to screen size.

## Solution Implemented

### Global Container Configuration

The Tailwind `container` class is now configured globally in `tailwind.config.js` with:

```javascript
container: {
  center: true,  // Automatically centers container
  padding: {
    DEFAULT: '1rem',   // 16px - Mobile
    sm: '2rem',        // 32px - Small tablets (640px+)
    lg: '4rem',        // 64px - Desktop (1024px+)
    xl: '5rem',        // 80px - Large desktop (1280px+)
    '2xl': '6rem',     // 96px - Extra large (1536px+)
  },
}
```

### Responsive Breakpoints

| Screen Size | Breakpoint | Horizontal Padding | Use Case |
|-------------|------------|-------------------|----------|
| Mobile | < 640px | 16px (1rem) | Phones |
| Small | ≥ 640px | 32px (2rem) | Small tablets |
| Large | ≥ 1024px | 64px (4rem) | Laptops |
| XL | ≥ 1280px | 80px (5rem) | Desktop monitors |
| 2XL | ≥ 1536px | 96px (6rem) | Large monitors |

## How to Use

Simply use the `container` class in your components:

```tsx
<div className="container">
  {/* Your content here */}
</div>
```

The container will automatically:
- Center itself horizontally
- Apply responsive padding based on screen size
- Maintain proper spacing from browser edges

## Best Practices

### ✅ Do This

```tsx
// Good - Simple container usage
<section className="py-20">
  <div className="container">
    <h1>Welcome</h1>
    <p>Content here...</p>
  </div>
</section>

// Good - Container with max-width for narrower content
<div className="container max-w-4xl">
  <article>Long-form content...</article>
</div>
```

### ❌ Avoid This

```tsx
// Bad - Adding manual padding defeats the purpose
<div className="container px-4">
  {/* The container already has responsive padding! */}
</div>

// Bad - Full-width sections that should use container
<section className="px-4">
  {/* Use container instead */}
</section>
```

## Common Patterns

### Full-Width Background, Constrained Content

```tsx
<section className="bg-muted/50 py-20">
  <div className="container">
    <h2>Section Title</h2>
    <p>Content with proper spacing</p>
  </div>
</section>
```

### Centered Narrow Content

```tsx
<div className="container max-w-2xl">
  <article className="prose">
    {/* Blog post or article content */}
  </article>
</div>
```

### Grid Layouts

```tsx
<div className="container">
  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
    <Card>...</Card>
    <Card>...</Card>
    <Card>...</Card>
  </div>
</div>
```

## Visual Spacing Scale

```
Mobile (320px screen)
├─ 16px ─┤ Content ├─ 16px ─┤
          (288px wide)

Tablet (768px screen)
├─── 32px ───┤ Content ├─── 32px ───┤
              (704px wide)

Desktop (1440px screen)
├───── 80px ─────┤ Content ├───── 80px ─────┤
                  (1280px wide)
```

## Implementation Details

### Files Modified

1. **`apps/web/tailwind.config.js`** - Added container configuration
2. **`tailwind.config.js`** (root) - Added for consistency

### Why This Approach?

1. **Consistency** - All pages automatically follow the same spacing rules
2. **Responsive** - Adapts to screen size without manual breakpoints
3. **Maintainable** - Change once, affects entire application
4. **Industry Standard** - Follows modern web design best practices
5. **Performance** - No runtime calculations, pure CSS

## Testing

Visit any page on different screen sizes to verify:
- ✅ Mobile: Content has comfortable 16px margins
- ✅ Tablet: Increased 32px margins for better readability
- ✅ Desktop: Generous 64-80px margins prevent content from touching edges
- ✅ Large screens: Content doesn't stretch too wide, maintains readability

## References

This spacing system follows patterns from popular landing page frameworks:
- Tailwind UI components
- shadcn/ui examples
- Vercel landing pages
- Stripe marketing pages
- Linear app design system

## Troubleshooting

### Content Still Touching Edges?

1. Verify you're using `className="container"` (not `px-4` or manual padding)
2. Check that parent elements aren't overriding container styles
3. Clear browser cache and hard reload (Cmd+Shift+R / Ctrl+Shift+F5)

### Content Too Narrow on Large Screens?

Use `max-w-*` utilities for specific sections:
```tsx
<div className="container max-w-7xl">
  {/* Content can stretch wider on large screens */}
</div>
```

### Need Custom Spacing for One Section?

Override with utility classes:
```tsx
<div className="container !px-8 lg:!px-12">
  {/* Custom spacing with ! (important) modifier */}
</div>
```
