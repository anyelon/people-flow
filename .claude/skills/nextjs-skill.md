# Auto-generated from CLAUDE.md refactor

# Next.js & Build Guidelines Skill

## Development Server

- **web** uses Next.js 16 for server-side rendering and development
- Hot Module Replacement (HMR) works for code in `apps/web/src/`

## Environment Variables

- Next.js uses `NEXT_PUBLIC_` prefix for client-side environment variables
- Access via `process.env.NEXT_PUBLIC_*` in client code
- Server-side code can access all environment variables via `process.env`
- Create `.env.local` files from `.env.sample` templates

## Security Best Practices

- Sanitize user input before rendering
- Use Content Security Policy (CSP) headers
- Never expose sensitive keys or tokens to the client
- Validate all API inputs on the server side

## Performance Optimization

- Use lazy imports for code splitting: `const Component = React.lazy(() => import('./Component'))`
- Optimize bundle size by avoiding unnecessary dependencies
- Use Next.js automatic code splitting for pages and dynamic imports
- Monitor bundle size with Next.js build analysis and @next/bundle-analyzer

## Next.js App Router Patterns

- Use `src/app/` directory for pages and layouts
- API routes in `src/app/api/` as route handlers (route.ts files)
- Server components by default, add 'use client' for client components
- Environment variables: Use `.env.local` for local development

## Styling with Tailwind CSS

- Global styles and Tailwind directives: `apps/web/src/app/global.css`
- Configuration: `tailwind.config.js` at root
- CSS variables for theming defined in global.css
- Use utility classes directly in JSX

## shadcn/ui Components

- Configuration: `components.json` at root
- Component location: `apps/web/src/components/ui/`
- Utility function: `apps/web/src/lib/utils.ts` (cn helper for class merging)
- Add components: `npx shadcn@latest add [component-name]`
- Components are copied into your codebase (not installed as dependencies)
- Fully customizable - edit component files directly as needed
