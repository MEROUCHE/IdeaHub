# IdeaHub Frontend — Assumptions & Decisions Log

## Step 1b

- TypeScript is pinned to `^5` (5.9.3): `openapi-typescript` 7 requires TypeScript `^5` as a peer and fails at runtime under the Vite template's TypeScript 7.
- MSW v3 is used: the server listens with `onUnhandledFrame: "error"` (renamed from `onUnhandledRequest` in MSW v2).
- Tests use the shadcn `Toaster` (`src/components/ui/sonner.tsx`) mounted in `main.tsx` alongside `QueryClientProvider` and `RouterProvider`.

## Step 2a

- The generated schema in `src/api/schema.d.ts` is stale: categories are still `PROJECT | EVENT | IMPROVEMENT | OTHER` and `AuthorDto` has no `fullName`. Per the plan and this step, `src/lib/categories.ts` uses `PROJECT, EVENT, EDUCATION, COMMUNITY, OTHER`, and `displayName` accepts an optional nullable `fullName`. When `docs/openapi.json` is refreshed (Phase 0), switch `Category` to the schema-derived type and drop the local `fullName` extension.
- `initials` for a one-word name returns its first two letters uppercased (e.g. `Samir` -> `SA`); an empty name returns an empty string.
- StatusBadge tone colors use Tailwind's amber/green/red/gray palettes as named in the plan's design system.

## Step 2b

- The wordmark's purple accent ("hub.") is sampled from the mockups at about `#5E3090` and rendered with Tailwind's `violet-800`, since no purple text token exists yet; add a token in a later design-system step if desired.
- The Admin pill marker is a small lime diamond (`rotate-45`), matching the pale dot in the admin mockup.
