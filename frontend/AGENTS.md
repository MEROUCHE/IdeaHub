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

## Commands (run from this folder, Windows)
- Dev: npm run dev (proxies /api to http://localhost:8080)
- Check: npm run lint, npm run build, npm test
- API types: npm run api:types

## Rules
- Auth is the httpOnly cookie. Never store tokens in localStorage.
- No dangerouslySetInnerHTML. No any. No console.log.
- DTO types come from the generated OpenAPI file, never hand-written.
- Files under about 150 lines, one file per tool call. No license headers or long comments.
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