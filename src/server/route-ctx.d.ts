/**
 * The second argument every API route handler receives: its URL parameters.
 * A catch-all segment ([...file]) arrives as a string array.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- params differ per route
type RouteCtx = { params: Promise<Record<string, any>> };
