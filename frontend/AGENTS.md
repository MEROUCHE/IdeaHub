# IdeaHub Frontend: Agent Instructions

## Project
IdeaHub is a community idea platform. This folder is the FRONTEND ONLY:
React + TypeScript + Vite single-page app calling the Spring Boot API under /api.
Never edit ../backend or root files (compose.yaml, .env).

## Read first
- docs/frontend-plan.md: full spec (design system, pages, behaviour, phases)
- ASSUMPTIONS.md: decisions already made (overrides the plan where they differ)
- design/: mockups to match
- docs/openapi.json: API contract (copy of the root docs/openapi.json)

## Stack
React, TypeScript strict, Vite, React Router, TanStack Query, Tailwind CSS,
shadcn/ui, React Hook Form + Zod, sonner, lucide-react, Vitest + Testing Library + MSW.
No Redux. Fonts via @fontsource.

## Production deployment (nginx and 429 handling)
- `nginx.conf` is used by both the dev stack and `compose.prod.yaml`. Keep its
  `map $http_x_forwarded_proto $forwarded_proto` (incoming header wins, else
  `$scheme`) for `X-Forwarded-Proto` and `X-Forwarded-For
  $proxy_add_x_forwarded_for`, so Caddy's HTTPS scheme reaches the backend in
  production while the dev stack still behaves as before. Only Caddy publishes
  ports in `compose.prod.yaml`; nginx serves the SPA and proxies `/api` to
  `backend:8080` internally.
- Auth endpoints are rate limited by the backend and return HTTP 429 with
  `Retry-After`. Login shows the form-level error "Too many attempts. Please
  wait a few minutes and try again." (from `TOO_MANY_ATTEMPTS_MESSAGE` in
  `features/auth/errors.ts`); Join shows the same text as a toast. Other errors
  keep their existing messages. See `../docs/DEPLOYMENT.md`.

## Commands (run from this folder, Windows)
- Dev: npm run dev (proxies /api to http://localhost:8080)
- Check: npm run lint, npm run build, npm test (all three must pass with 0 lint warnings)
- API types: npm run api:types (must leave `src/api/schema.d.ts` unchanged unless the contract changed)

## Rules
- Auth is the httpOnly cookie. Never store tokens in localStorage.
- No dangerouslySetInnerHTML. No any. No console.log.
- DTO types come from the generated OpenAPI file, never hand-written. Run
  `npm run api:types` after contract changes and confirm `src/api/schema.d.ts` only changes then.
- Keep files under about 150 lines, one file per tool call. No license headers or long comments.
- Keep lint at 0 warnings (`npm run lint`); fix warnings in source, not by disabling rules.
- Use the shared hooks/helpers instead of copying logic: `lib/searchParams` (`useUrlParams`),
  `api/queryPolicy` (`shouldRetryQuery`), `lib/useDebouncedSearchValue`,
  `lib/useScrollToList`, `lib/formErrors`, `lib/fieldLimits`, feature `cache.ts` helpers and
  `features/profile/cache.ts`. Add tests for new shared hooks.
- Keep the feed/request regression tests green (feed waits for `useCurrentUser` before querying;
  no duplicate viewer-scoped requests; cache keys stay viewer-scoped).
- Do not add a catch-all `vendor` manual chunk in `vite.config.ts`: lazy-only dependencies must stay
  in lazy chunks. Keep route pages lazy (including login/join/detail) and fonts limited to the
  latin subset/used weights (`src/fonts.css` + latin JetBrains Mono CSS).
- Animate only `transform` and `opacity` (plus `color`/`box-shadow` transitions on
  hover/focus), using the motion tokens in `src/index.css` (`--motion-fast/base/slow`,
  120-250ms ease-out). Never animate width/height/top/left/margins in loops, and no
  exit animation may block navigation. Always respect `prefers-reduced-motion`
  (CSS block in `index.css` plus JS checks before FLIP/smooth scroll).
- Popular feed lists (`sort=popular`, no `authorId`) are re-sorted locally through
  `sortIdeasPopular` in `features/ideas/ordering.ts` inside the shared idea-cache
  update path; never re-sort recent, author, my-ideas, admin or comment lists that
  way. After a vote settles, a single shared 1200ms debounce invalidates only the
  active popular lists (see `useToggleVote`).
- Do only the step requested. Do not add libraries beyond the plan.
- Run lint, build and test after each step, then stop.
- Unclear? Choose the simplest option and add it to ASSUMPTIONS.md.
- Screens without a mockup (see plan section 16) must reuse the existing shared
  components and tokens only. After building one, note the layout choices in
  ASSUMPTIONS.md and stop for owner review.

## Progress
- Phase 0 (backend changes B1 to B4): done
- Phase 1 scaffold (1a + 1b): done
- Phase 2 layout and design system (2a–2f): done
- Phase 3 auth (3a–3c): done
- Phase 4 feed, voting, details, comments (4a–4d): done
- Phase 5 member area (5a–5d): done
- Phase 6 admin (all parts): done
- Phase 7 quality (resilience, performance, accessibility, responsive, axe tests, consistency, docs): done
- Phase 8 docker/compose wiring: done
- Profile photos and public profiles (upload/remove, /members/:id, author links): done; mockup-less screens recorded in ASSUMPTIONS.md and awaiting owner review
- Production deployment support (429 messages, proxy header preservation): done