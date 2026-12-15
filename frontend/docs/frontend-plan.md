# IdeaHub Frontend: Implementation Plan and Agent Instructions

Prepared for AI coding agents. Behaviour comes from the IdeaHub system design and the backend contract (`docs/openapi.json`). Look and feel comes from the nine mockups saved in `frontend/design/`.

## 1. How to use this document

- You build ONLY the frontend in `frontend/`: a React single-page app that talks to the Spring Boot API under `/api`. Never edit `backend/` or root files (`compose.yaml`, `.env`) unless the step says so.
- Work one step at a time (section 12). Finish and verify it before moving on.
- The backend enforces every rule. The frontend improves usability (hiding buttons, showing messages) and never replaces those checks.
- Where this document is silent, choose the simplest option and record it in `frontend/ASSUMPTIONS.md`.
- Keep files small (about 150 lines at most) and write one file per tool call. No license headers, no long comments.
- After each step run `npm run lint`, `npm run build` and `npm test`, then summarize what was done and what comes next.

## 2. Backend changes required first (Phase 0)

The mockups need four small backend changes. The backend agent does them before the frontend steps that depend on them.

| ID | Change | Why |
| --- | --- | --- |
| B1 | Categories become PROJECT, EVENT, EDUCATION, COMMUNITY, OTHER. A new Flyway V2 migration replaces the check constraint; existing IMPROVEMENT rows become OTHER. Update the enum, validation and tests. | The feed chips and the propose form show these five |
| B2 | AuthorDto gets a nullable `fullName` in every DTO that embeds it | Cards show full names and initials; fall back to username when null |
| B3 | `GET /admin/ideas` accepts `status=ALL` and a `search` parameter (case-insensitive match on title, author username or author full name) | Dashboard tabs Pending, Approved, Rejected, Archived, All, and the search box |
| B4 | New `GET /admin/stats` returning pendingIdeas, publishedIdeas, members, totalVotes (ADMIN only) | The four stat cards |

Also fix the logout `@ApiResponse` to 204 if still pending. Each change needs tests, `./mvnw verify` must stay green and the smoke script must still pass. Afterwards rebuild the container and refresh `docs/openapi.json`.

## 3. Scope and decisions

- English UI. Light theme only (the mockups show no other). Responsive from 360px wide.
- Email cannot be changed (the profile shows it read-only). The avatar is an https URL field, with no upload. Role ADMIN is shown as Owner and MEMBER as Member.
- Out of scope: dark mode, translations, notifications, real-time updates, image upload, nested comments.

## 4. Tech stack

| Area | Choice |
| --- | --- |
| Core | React, TypeScript (strict), Vite (latest stable versions) |
| Routing | React Router |
| Server state | TanStack Query (no Redux; the only client state is UI state) |
| Styling | Tailwind CSS and shadcn/ui (copied-in components) |
| Forms | React Hook Form, Zod, @hookform/resolvers |
| Feedback and icons | sonner (toasts), lucide-react |
| API types | openapi-typescript, generated from `docs/openapi.json` |
| Fonts | @fontsource packages, self-hosted (no external requests) |
| Tests | Vitest, React Testing Library, MSW |

Never store a token in localStorage: auth is the httpOnly cookie. Never use `dangerouslySetInnerHTML`.

## 5. Design system (from the mockups)

Look at the images in `frontend/design/` before building any component. The colors below are approximations: sample exact values from the images.

| Token | Approx. value | Used for |
| --- | --- | --- |
| cream | #F7F5E8 | page background |
| ink | #1F1427 | text, primary buttons, admin hero, footer |
| lavender | #E3D5FB | cards, hero bands, header pills |
| lime | #E2F68A | pinned strip, Join panel, Propose hero |
| peach | #F7B99B | illustration accents |
| status colors | amber, green, red, gray | Pending, Approved, Rejected, Archived badges |

- **Typography:** a bold display serif (Fraunces) for the wordmark, page titles and card titles; a clean sans (DM Sans) for body text and forms; a monospace (JetBrains Mono) for small labels such as badges, tags and the Pinned by the owner strip.
- **Shapes:** 1px ink borders, about 14px radius on cards, 8 to 10px on inputs, full pills for chips and nav, and a hard offset shadow (about `0 3px 0` ink) on cards and dropdowns. Primary buttons are ink fill with a right arrow; secondary buttons are outlined with a diagonal arrow.
- **Layout:** centered container, max width about 1040px. Header: logo left, pill nav center, user area right. Bottom: a call-to-action band, then a dark footer bar.
- **Illustrations:** simple inline SVG line art (door, plus card, pencil on paper, ID card, admin panel, boxes) built as small React components. No external images. The CSCC logo comes from `frontend/public/logo.svg`, provided by the owner.
- **Shared components, built once:** Header, Footer, PageHero, IdeaCard, VoteButton, CategoryTag, StatusBadge, Avatar (initials), FormField, EmptyState, Pagination, ConfirmDialog.

## 6. Pages and routes

| Route | Access | Content | API |
| --- | --- | --- | --- |
| `/` | Public | Feed: title 'Proposals from the CSCC community.', search box, sort select (Most popular default, Most recent), chips (All Ideas, Projects, Events, Education, Community, Other), idea cards, pagination | GET /ideas |
| `/ideas/:id` | Public | Back link, category tag, title, author, date, vote button, description, comments (form for members, log in prompt for visitors) | GET /ideas/{id}, GET and POST /ideas/{id}/comments, PUT and DELETE /ideas/{id}/vote |
| `/login` | Guests | Welcome back split card with identifier and password | POST /auth/login |
| `/join` | Guests | Join IdeaHub split card with username, email, password; on success go to /login with a toast | POST /auth/register |
| `/profile` | Member | My profile: hero, profile photo upload/remove section (JPEG/PNG, at most 2 MB), name, @username and role, a View public profile link, fields full name, username, email (read-only), biography, Save | GET and PUT /profile, POST and DELETE /profile/avatar |
| `/members/:id` | Public | Public profile: photo, name, @username, role, member since, biography, published-idea and vote counts, the member's published ideas with voting and pagination; owners also see an Edit profile button | GET /users/{id}, GET /ideas?authorId={id} |
| `/my-ideas` | Member | Own ideas with status badge, dates, vote and comment counts, rejection reason, Edit and Withdraw, and a Propose an idea button | GET /me/ideas, DELETE /ideas/{id} |
| `/ideas/new` | Member | Propose an idea: lime hero, notice 'Every idea is reviewed by the owner before being published.', title with 0/120 counter, category select, description | POST /ideas |
| `/my-ideas/:id/edit` | Member | Same form, prefilled; saving a published idea warns that it returns to review | GET and PUT /ideas/{id} |
| `/admin` | Admin | Dark hero with Live badge, four stat cards, Idea management table with status tabs and search, Review button | GET /admin/stats, GET /admin/ideas |
| `/admin/ideas/:id` | Admin | Full idea, actions by status, comment moderation | GET /ideas/{id}, POST /admin/ideas/{id}/approve, reject, pin, unpin, archive, DELETE /comments/{id} |
| `*` | Public | 404 page | none |

Header states: a visitor sees the Feed pill, a Log in link and a Join button. A member sees the Feed and My ideas pills and a user menu (avatar initials, name, chevron) with My profile and Sign out. An admin also sees an Admin pill. The active pill is dark. A footer band reads 'Ideas travel further together.' with links Explore the feed and Propose an idea.

## 7. Auth and API client

- `src/api/client.ts` is a thin fetch wrapper: base path `/api`, JSON in and out, same-origin credentials, and typed errors parsed from ProblemDetail (status, title, detail, errors by field).
- `useCurrentUser` calls GET /auth/me with retry off. A 401 means visitor, not an error. Login success sets the cache. Logout posts /auth/logout, clears the whole query cache and shows the toast 'Signed out.'
- Guards: RequireAuth (redirects to `/login?next=...`), RequireAdmin (non-admins see the 404 page), GuestOnly (logged-in users go to `/`).
- Any 401 from a non-auth call clears the user cache and redirects to /login with a toast. A 403 shows a toast saying the user does not have permission.
- Form errors: map ProblemDetail field errors onto the matching fields; otherwise show `detail` in a toast. A duplicate username or email (409) appears on that field.
- In development the Vite proxy forwards `/api` to `http://localhost:8080`, so the app and the API share one origin and cookies work. Production Nginx does the same.

## 8. Behaviour details

- **Feed:** the URL keeps the state (q, category, sort, page) so links can be shared. Search is debounced by 300 ms. Page size 10 with previous and next controls.
- **Idea card:** left lime strip with a pin icon and 'Pinned by the owner' when isFeatured; category tag with icon; serif title with an arrow; two-line excerpt; author initials, name and published date; vote button (arrow up and count); comment count.
- **Voting:** PUT or DELETE /ideas/{id}/vote with an optimistic update and rollback on error. A visitor who clicks goes to /login with a toast.
- **Comments:** oldest first. Owners edit and delete their own, admins delete any. Show 'Edited' when updatedAt differs from createdAt.
- **Profile photo:** choosing a file uploads it immediately (multipart part `file`, no manual Content-Type) after client-side checks (JPEG/PNG only, at most 2 MB) with a spinner overlay and disabled buttons while pending; success updates the profile and header caches and invalidates idea, comment and member queries. Removal asks for confirmation first. Author names on cards, idea detail, comments and admin screens link to `/members/{id}` (except in My ideas).
- **My ideas:** status badges Pending (amber), Approved (green), Rejected (red), Archived (gray). Rejected ideas show the reason and an Edit and resubmit action. Withdraw asks for confirmation (approved ideas become archived; pending and rejected ones are deleted).
- **Admin dashboard:** stats from /admin/stats; tabs Pending, Approved, Rejected, Archived, All map to status; the search box is debounced; table columns are Proposal (title, author, category), Status, Submitted, Actions. The review page offers Approve and Reject (dialog with a required reason) for pending ideas, and Pin or Unpin and Archive (with confirmation) for approved ones. Rejected and archived ideas have no actions.
- Every list has loading skeletons, an empty state and an error state with a Retry button.

## 9. Validation (Zod, mirrors the backend)

Username 3 to 30 characters (letters, digits, underscore, dot, hyphen); valid email; password 8 to 72; full name up to 100; biography up to 500; profile photo JPEG/PNG file, at most 2 MB; idea title 3 to 120; description 10 to 5000; category required; comment 1 to 1000 after trimming; rejection reason 1 to 500.

## 10. Project structure

`src/api` (client, generated types), `src/components/ui` (shadcn), `src/components` (shared), `src/features/{auth,ideas,comments,profile,admin}` (hooks, components, pages), `src/routes` (router, guards), `src/lib` (utilities, date formatting, category and status maps), `src/test` (setup, MSW handlers). DTO types come from the generated file and are never copied by hand.

## 11. Conventions

TypeScript strict, no `any`. Function components and hooks. Query keys defined in one place per feature. Dates shown like 'Dec 11, 2026'. Accessible by default: a label on every input, visible focus, keyboard-operable menus and dialogs, and color never the only status signal. No `console.log`. Do not add libraries beyond section 4 without a reason recorded in ASSUMPTIONS.md.

## 12. Implementation phases

Each phase is split into small steps (one page or one feature), one agent session per step, with a commit after each.

- **Phase 0 (backend agent):** B1 to B4, refreshed `docs/openapi.json`, tests green.
- **Phase 1, Scaffold:** Vite React TypeScript app in `frontend/` (leave any existing Dockerfile and nginx.conf untouched), Tailwind, shadcn init, fonts, design tokens, router with empty pages, QueryClientProvider, Vite proxy, script `npm run api:types`, Vitest setup. Done when the dev server runs and build and tests pass.
- **Phase 2, Layout and design system:** header (three states), footer band and bar, PageHero, shared components, Toaster, SVG illustrations, a temporary `/styleguide` route. Done when it visually matches the mockups.
- **Phase 3, Auth:** API client, useCurrentUser, Login, Join, logout, guards, 401 handling, tests for validation and guards.
- **Phase 4, Feed and details:** filters, cards, pagination, details page, voting, comments. Tests for the optimistic vote rollback and feed URL state.
- **Phase 5, Member area:** propose, my ideas, edit and withdraw, profile.
- **Phase 6, Admin:** stats, table, review page and actions, comment moderation.
- **Phase 7, Quality:** skeletons, empty and error states, 404, a mobile pass at 375px, an accessibility pass, remaining tests.
- **Phase 8, Docker:** needs repo root access, see section 13.

## 13. Docker and compose

The frontend service was removed from `compose.yaml` on purpose and is added back only in Phase 8.

- `frontend/Dockerfile`: a Node build stage (`npm ci`, `npm run build`), then `nginx:alpine` serving `dist`.
- `frontend/nginx.conf` must start with the `server` block (a stray `FROM` line was found in it earlier; delete it). It serves the SPA with a fallback to `index.html`, proxies `/api/` to `http://backend:8080` without stripping the prefix, enables gzip and caches hashed assets.
- `compose.yaml`: add a `frontend` service built from `./frontend`, depending on `backend`, with ports `127.0.0.1:${FRONTEND_PORT:-8082}:80`. Add FRONTEND\_PORT to `.env.example`. Keep the backend port published for development.
- Verify with `docker compose up --build`, the browser at the frontend port, and the backend smoke script pointed at the frontend port (it must also pass through Nginx).
- Update the root README: one command to run everything, and the ports.

## 14. Acceptance criteria

| Scenario | Expected result |
| --- | --- |
| Visitor opens the feed | Approved ideas show; search, chips and sort work; pinned ideas come first |
| Visitor clicks vote or comment | Sent to login with a toast, then back after login |
| Visitor joins and logs in | The header shows the member menu |
| Member proposes an idea | Success toast; it appears in My ideas as Pending |
| Admin approves | The idea appears in the feed |
| Admin rejects with a reason | The author sees the reason in My ideas |
| Admin pins | The idea is first, with 'Pinned by the owner' |
| Member double-clicks vote | One vote; counts stay consistent |
| Member opens /admin | Sees the 404 page |
| Session expires | The next action sends the user to login |
| Mobile at 375px | No horizontal scroll; menus usable |
| `docker compose up` | The whole app works at the frontend port |

## 15. Definition of done

`npm run lint`, `npm run build` and `npm test` pass; no TypeScript errors; every route in section 6 works against the real backend; screens match the mockups closely; no secrets in code; ASSUMPTIONS.md lists the open decisions.
