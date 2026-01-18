# Auto-generated from CLAUDE.md refactor

# Performance & Efficiency Skill

## Concurrency

- **Use `Promise.all()`** to execute independent asynchronous operations in parallel
- Never use synchronous I/O in production code (`fs.readFileSync`, etc.) - always use asynchronous counterparts
- Utilize Node.js Streams for large file I/O or data processing

```typescript
// ❌ Bad: Sequential execution
const user = await fetchUser(id);
const orders = await fetchOrders(id);
const settings = await fetchSettings(id);

// ✅ Good: Parallel execution
const [user, orders, settings] = await Promise.all([
  fetchUser(id),
  fetchOrders(id),
  fetchSettings(id),
]);
```

## Database Optimization

- **Connection pooling** required for all database connections
- **Avoid fetching unnecessary attributes** - use projection to select only needed fields
- **Index frequently queried fields** - ensure appropriate indexes are used for query patterns
- **Prevent N+1 queries** - use batch operations or fetch related items in single query instead of loops

```typescript
// ❌ Bad: N+1 query problem
for (const item of items) {
  item.details = await db.get({ id: item.detailId });
}

// ✅ Good: Batch operation
const detailIds = items.map(item => item.detailId);
const details = await db.batchGet(detailIds);
const itemsWithDetails = items.map(item => ({
  ...item,
  details: details.find(d => d.id === item.detailId)
}));
```

## API Best Practices

- **Pagination**: Always paginate large datasets; default page size: 20-50 items
- **Rate limiting**: Implement rate limiting on all public API endpoints
- **Caching**: Cache slow operations like API or database calls
- **Bundle optimization**: Use dynamic imports for code splitting

```typescript
// Dynamic imports for code splitting
const Modal = React.lazy(() => import('./Modal'));
```
