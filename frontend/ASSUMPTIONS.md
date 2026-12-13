# IdeaHub Frontend — Assumptions & Decisions Log

## Step 1b

- TypeScript is pinned to `^5` (5.9.3): `openapi-typescript` 7 requires TypeScript `^5` as a peer and fails at runtime under the Vite template's TypeScript 7.
- MSW v3 is used: the server listens with `onUnhandledFrame: "error"` (renamed from `onUnhandledRequest` in MSW v2).
- Tests use the shadcn `Toaster` (`src/components/ui/sonner.tsx`) mounted in `main.tsx` alongside `QueryClientProvider` and `RouterProvider`.
