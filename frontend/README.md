# IdeaHub Frontend

A React + TypeScript (strict) single-page app built with Vite. It talks to the
Spring Boot backend under `/api`; authentication uses the backend's httpOnly
cookie, so no tokens are stored in the browser.

## Stack

- React 19, TypeScript strict, Vite
- Tailwind CSS v4 with design tokens (cream, ink, lavender, lime, peach,
  brand purple) and shadcn/ui components in `src/components/ui`
- React Router (data router), TanStack Query for server state
- React Hook Form + Zod for forms, sonner for toasts, lucide-react icons
- Fonts self-hosted via `@fontsource` (Fraunces Variable, DM Sans Variable,
  JetBrains Mono)
- Tests: Vitest + Testing Library + MSW, with vitest-axe accessibility smoke tests

## Scripts

| Command             | What it does                                         |
| ------------------- | ---------------------------------------------------- |
| `npm run dev`       | Start the Vite dev server (proxies `/api`)           |
| `npm run build`     | Type-check and build to `dist/`                      |
| `npm run lint`      | Run oxlint                                           |
| `npm test`          | Run the Vitest suite once (jsdom + MSW)              |
| `npm run api:types` | Regenerate `src/api/schema.d.ts` from the OpenAPI spec |
| `npm run preview`   | Preview the production build locally                 |

## Running against the backend

1. Start the backend (see the repository root README / `compose.yaml`) so it
   listens on `http://localhost:8080`.
2. Run `npm install`, then `npm run dev`.
3. Open the Vite URL (usually `http://localhost:5173`).

In development the Vite proxy forwards `/api` to `http://localhost:8080`
without rewriting the path, so the app and the API share one origin and the
auth cookie works. There are no frontend environment variables to set.

## Regenerating API types

`docs/openapi.json` is a copy of the backend's OpenAPI document. After
refreshing it, run:

```sh
npm run api:types
```

This regenerates `src/api/schema.d.ts` with openapi-typescript. Do not edit
the generated file by hand; DTO types in the app always come from it.

## Running tests

```sh
npm test                                        # whole suite
npx vitest run src/features/ideas/FeedPage.test.tsx  # single file
```

Tests run in jsdom with an MSW server (`src/test/server.ts`, handlers default
in `src/test/handlers.ts`). Global async-util, test, and hook timeouts are set
in `src/test/setup.ts` and `vite.config.ts` to avoid load-dependent flakes.

## Folder structure

```text
src/
  api/            fetch client, session handlers, generated schema types
  components/     shared UI (Header, Footer, cards, FormField, states),
                  ui/ (shadcn), illustrations/, skeletons/
  features/
    auth/         login/join pages, current-user/login/logout hooks, schemas
    ideas/        feed, detail, propose/edit form pages and hooks
    comments/     discussion queries and mutations
    profile/      profile page, photo upload/remove, schema and hooks
    members/      public profile page (/members/:id) and hook
    my-ideas/     own-ideas list, edit page, withdraw mutation
    admin/        dashboard, review page, stats/table/comments panels
    styleguide/   dev-only component showcase at /styleguide
  routes/         router (appRoutes) and route guards
  lib/            formatting, categories/status maps, roles, safe-next, errors, useFlip
  test/           Vitest setup, MSW server/handlers, accessibility smoke tests
docs/
  openapi.json    copy of the backend OpenAPI contract
  frontend-plan.md  full frontend specification
design/           mockups the UI is matched against
```

Route-level code splitting keeps the feed, idea detail, login and join pages
in the main bundle; admin, profile, public member profile, my-ideas, edit and
propose pages load on demand with a skeleton fallback.

Profile photos are uploaded from the profile page (JPEG/PNG, at most 2 MB)
and removed after confirmation; the header avatar updates immediately. Every
author name (idea cards, idea detail, comments, admin screens) links to the
public profile at `/members/:id`.

## Motion and live feed re-ordering

Light transitions use the tokens in `src/index.css` (`--motion-fast` 120ms,
`--motion-base` 200ms, `--motion-slow` 250ms, ease-out) and keyframe utilities
(`motion-fade-in`, `motion-rise-in`, `motion-pop`, `motion-highlight`,
`motion-route-in`). Only `transform` and `opacity` are animated (plus
color/box-shadow on hover/focus), and everything is disabled under
`prefers-reduced-motion`.

On the "Most popular" feed, voting re-sorts the cached page immediately
(`sortIdeasPopular` in `features/ideas/ordering.ts`: featured, then votes, then
published date, then id) and the moved cards FLIP-animate to their new
positions, with a lime highlight (and scroll-into-view when needed) on the
voted card. About 1200ms after the last vote settles, the active popular lists
are refetched once to reconcile page boundaries. "Most recent" never reorders.
