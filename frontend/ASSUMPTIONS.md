# IdeaHub Frontend — Assumptions & Decisions Log

## Step 1b

- TypeScript is pinned to `^5` (5.9.3): `openapi-typescript` 7 requires TypeScript `^5` as a peer and fails at runtime under the Vite template's TypeScript 7.
- MSW v3 is used: the server listens with `onUnhandledFrame: "error"` (renamed from `onUnhandledRequest` in MSW v2).
- Tests use the shadcn `Toaster` (`src/components/ui/sonner.tsx`) mounted in `main.tsx` alongside `QueryClientProvider` and `RouterProvider`.

## Step 2a

- `initials` for a one-word name returns its first two letters uppercased (e.g. `Samir` -> `SA`); an empty name returns an empty string.
- StatusBadge tone colors use Tailwind's amber/green/red/gray palettes as named in the plan's design system.

## Step 2b

- The Admin pill marker is a small lime diamond (`rotate-45`), matching the pale dot in the admin mockup.

## Step 2c

- The brand purple accent is the `--brand` theme token (`#5e3090`, sampled from the mockups), exposed as `text-brand`/`bg-brand`; the Header wordmark no longer uses Tailwind `violet-800`.
- `Category` is derived from the regenerated schema (`IdeaSummary.category`) and `displayName` accepts the generated `AuthorDto` shape (with nullable `fullName`/`username`, as returned by the backend).
- `useCurrentUser` was a Phase 2 stub returning `{ user: null }`; replaced by the real hook in step 3a, while `AppLayout`'s no-op `onSignOut` is replaced in step 3b.

## Step 2e

- Non-featured idea cards use the white card background (`bg-card`, sampled `#FEFDF9`): the mockups show white cards on the cream page, with featured ideas highlighted in lavender (plus the lime pinned strip).
- IdeaCard titles use the stretched-link pattern (`after:absolute after:inset-0` on the title link, vote column at `z-10`), so the whole card navigates while the vote button stays separately clickable and focusable.

## Step 3a

- Generated `UserDto` fields are all optional, but the backend always sends `username` and `role`; `useCurrentUser` narrows them to required (`CurrentUser`) at its return boundary so the unedited `AppLayout`/Header props type-check. The query cache itself stores the raw `UserDto`.
- The 409 field mapping in `getAuthFieldErrors` checks the detail text for "username" first, then "email"; duplicate details are assumed to name a single field.

## Step 3b

- The global 401 handler clears `authKeys.me`, toasts once via a fixed sonner id, and navigates to `/login?next=...` through the exported router instance; it skips the navigation when already on `/login` (the unit tests pass a memory router to `installSessionHandlers` instead of the browser singleton).

## Step 4a

- The feed mockup crops the page heading, showing only the subtitle "Proposals from the CSCC community."; the page uses a serif "Community ideas" heading with that subtitle below it.

## Step 4b

- Voting is optimistic: the toggle mutation snapshots every cached idea copy (all feed pages plus the detail entry), flips `hasVoted`/count locally, then reconciles with the server response on success and restores the snapshot on error (invalidating idea queries on 404/409). Pending idea ids are tracked in the mutation hook so a card's button shows the pending state and ignores repeat clicks; visitors are redirected to login with a toast before any request.

## Step 4c

- The idea detail screen has no mockup, so it reuses only shared components and tokens: a "Back to feed" link above one large card (lavender when featured, white otherwise, following the feed card colors), with the pinned label as a lime mono pill next to the category tag, the author row swapping the date for a `StatusBadge` on non-approved ideas, vote + comment count under the author row, the description as plain wrapped text at a readable measure, the owner/admin actions as a button row under the description, a bordered rejection-reason notice inside the card, and a separate Discussion card below it. The loading skeleton mirrors this shape.

## Step 4d

- The discussion section has no mockup, so it reuses only shared components and tokens: one white card (same shell as the placeholder it replaced) containing a serif "Discussion" heading with a mono comment count, a divided comment list (small avatar, name, date, lavender "Edited" pill, plain wrapped text, quiet Edit/Delete text buttons), a full-width outlined "Load more comments" button, and the add form or login/status note in a separated area below the list; comment counts on the detail card and feed cards update through the shared idea cache (+1/-1 on add/delete, invalidated list on edit).

## Step 5b

- Profile saving writes the returned profile into the profile cache, copies username/fullName/avatarUrl into the `authKeys.me` cache (so the header updates without a reload), and invalidates the idea and comment query roots because cached author names are stale. The shared username Zod rule now lives in `usernameSchema` in the auth schemas and is reused by the profile schema.

## Step 5c

- The my-ideas screen has no mockup, so it reuses only shared components and tokens: a lavender hero (with the primary "Propose an idea" button in the hero badge slot), status filter pills mirroring the feed category chips, white idea cards with the category tag and status badge on the top row, a mono meta line (submitted/published dates, vote and comment counts), the rejection-reason notice box reused from the detail page, and a bottom actions row separated by a divider (outlined View/Edit links, a quiet danger Withdraw text button, and the approved-edit review hint inline). Withdraw confirmation reuses `ConfirmDialog` and closes only on success.

## Step 5d

- The edit screen has no mockup, so it reuses the propose shell (back link, lime hero with the pencil illustration, white form card) with status-specific subtitles; REJECTED shows the bordered owner-reason box plus a lavender "Saving sends it back for review." notice, APPROVED shows a triangle-alert warning box and confirms via the default-tone `ConfirmDialog` before sending, and ARCHIVED shows an empty-state card instead of the form. Saving requires dirty fields for PENDING/APPROVED (`requireDirty`) but not for REJECTED resubmission; a successful save writes the returned detail into its cache slot and invalidates my-ideas plus all public idea queries.

## Step 6

- The dashboard top and idea management table match the admin mockups. The review page and recent-comments panel have no mockups, so they reuse only shared components and tokens: the review page is a back link plus ink hero over a white detail card (category/status/pinned row, serif title, author row, mono meta line, vote/comment counts, plain-text description, rejection-reason box reused from the detail page), a separate Decision card below it (status-gated approve/reject/pin/archive actions with the reject reason in a danger `ConfirmDialog` and the archive confirm reusing the withdraw wording), and a Comments moderation card reusing the discussion list pattern with danger delete buttons; the recent-comments panel is a white card below the management card with divided rows (avatar, author/date, idea link + status badge, two-line-clamped content, danger delete) and standard pagination.

## Step 7

- WCAG AA contrast was computed for token pairs (status badges, category tags, mono/muted labels, brand purple on cream/card/lavender). All badge/tag/brand pairs already pass; three minimal fixes were applied: muted `text-ink/60` bumped to `text-ink/70` (was 3.99:1 on lavender, 4.41:1 on cream), danger-button hover text `red-600` → `red-700` on `red-50` (was 4.41:1, now 5.91:1), and the `--destructive` token darkened from `oklch(0.577 …)` to `oklch(0.54 …)` (was 4.37:1 on cream, now 4.86:1; 5.22:1 on card).
- Route-level code splitting: admin dashboard/review, profile, my ideas, edit, propose, member profile, idea detail, login and join pages are lazy chunks with a shared page skeleton fallback; feed stays in the main bundle. `vendor-react` groups React/ReactDOM/scheduler/React Router/TanStack Query; there is no catch-all vendor chunk so lazy-only dependencies (Zod/forms, dialog primitives) stay in lazy/shared chunks. The dev-only styleguide route is excluded from production builds.
- A global `prefers-reduced-motion` rule collapses animations/transitions, route changes move focus to the main landmark via `ScrollToTop`, and the styleguide renders its hero demos at heading level 2 so the page keeps exactly one `h1`.

## Profile photos and public profiles

- The public profile page (`/members/:id`) and the profile photo upload section have no mockups, so they reuse only shared components and tokens. Public profile layout: a "Back to feed" link above one lavender card holding an `xl` Avatar (eager-loaded), the display name as the `h1`, a mono `@username · role · Member since …` line, the biography when present, published-idea and vote-count pills, and an ink "Edit profile" button at the card's top right shown only to the owner. Below it, a serif "Published ideas" heading over the standard IdeaCard list (most recent first, page size 10, local page state) with the usual skeleton, empty, error and pagination states; an unknown id (or a 404 from `GET /users/{id}`) shows the standard 404 page.
- Photo upload layout: at the top of the profile card, an `xl` photo left of the member name/handle, a "Profile photo" heading with "JPEG or PNG, at most 2 MB" helper text, an ink Upload photo button and (only when a photo exists) an outlined Remove photo button opening the danger `ConfirmDialog`; while an upload/removal is pending both buttons disable and a spinner overlay covers the photo. A lavender "View public profile" pill link sits at the top right of the profile card. The invalid-type toast reads "Please choose a JPEG or PNG image."; the over-size, 400-detail and generic failure toasts follow the feature spec.
- Author names link to `/members/{id}` via a shared `AuthorLink` (plain text when there is no author id): on idea cards it sits above the stretched title link (`relative z-10`) so it stays separately clickable and keyboard-focusable without breaking card navigation, and it is also used on idea detail, every comment, and the admin review/table/recent-comment author names. My ideas author names are intentionally not linked (there is no author there).
- `Avatar` gained an `xl` size (`size-24`) for profile photos and an optional `eager` prop: the header, profile photo and public-profile hero load eagerly, all other avatars stay lazy. The idea list query key now includes `authorId` so a member's filtered list caches separately from the feed.
- Test note: jsdom's `FormData`/`File` are a different realm from the undici fetch MSW intercepts, so the profile upload tests substitute undici's `FormData` and Node's `File` and drive the input with `fireEvent.change`; the API client tests stub `fetch` to assert no manual `Content-Type` and that the untouched `FormData` (part `file`) is sent. Because of this, `undici` is declared explicitly in `devDependencies` (test-only).

## Motion (transitions and feed re-ordering)

- Motion tokens live in `src/index.css`: `--motion-fast` 120ms, `--motion-base` 200ms, `--motion-slow` 250ms and `--motion-ease` `cubic-bezier(0.22, 1, 0.36, 1)` (ease-out). Keyframes: `motion-fade-in` (opacity), `motion-rise-in` (opacity + `translateY(6px)` to 0), `motion-pop` (scale 1 → 1.18 → 1 over 180ms) and `motion-highlight` (lime ring fading out over 900ms). Utility classes: `motion-fade-in`, `motion-route-in` (150ms fade), `motion-rise-in`, `motion-pop` and `motion-highlight`; component-level color/transform transitions use the tokens through Tailwind duration classes. Only `transform`, `opacity`, `color` and `box-shadow` are animated; there are no exit animations that block navigation and no stagger above 30ms or beyond 6 items.
- The global `prefers-reduced-motion: reduce` block neutralizes all of the above (and turns off the FLIP/vendor animations and smooth scrolling); reduced-motion is also checked in JS before FLIP/window-scroll behaviour.
- Feed live re-ordering: popular (`sort=popular`) cached lists are re-sorted through the pure `sortIdeasPopular` in `features/ideas/ordering.ts` (featured, then votes, then `publishedAt`, then id, all descending) inside the shared idea-cache update path, so optimistic updates and server reconciles move cards immediately. Author lists, recent lists, my-ideas, admin and comment lists are never re-sorted this way. `sort=recent` does not reorder locally.
- After a vote settles, one shared debounce timer waits 1200ms (reset by every new vote, and never firing while a vote is in flight) and then invalidates only the current viewer's popular feed lists with `refetchType: "active"`; inactive cached pages are only marked stale. This is the reconciliation for ideas crossing a page boundary: the live re-sort only reorders within each fetched page, so cross-page correctness arrives with that refetch. The detail query and other lists are left alone.

## Production deployment

- **429 handling**: the backend rate-limits login and registration and returns
  HTTP 429 with a `Retry-After` header. `TOO_MANY_ATTEMPTS_MESSAGE` in
  `src/features/auth/errors.ts` is `"Too many attempts. Please wait a few minutes
  and try again."`. The login page sets it as the form-level error (preserving
  the existing behavior for 401/other errors), and the join page shows it as a
  toast (preserving field errors and other error toasts). No automatic retry is
  added for 429.
- **Proxy headers (`nginx.conf`)**: `map $http_x_forwarded_proto
  $forwarded_proto { default $http_x_forwarded_proto; "" $scheme; }` passes an
  incoming `X-Forwarded-Proto` from Caddy through to the backend and falls back
  to `$scheme` in the dev stack; `X-Forwarded-For` stays
  `$proxy_add_x_forwarded_for`. This keeps cookies/redirects HTTPS-aware in
  production (`TRUST_PROXY=true` on the backend) without changing dev behavior.
  `compose.prod.yaml` publishes only Caddy's ports; frontend nginx is internal.
- **API docs**: production disables springdoc, so Swagger/OpenAPI URLs return
  404; no frontend feature depends on them. Production setup, updates,
  backups and troubleshooting are documented in `../docs/DEPLOYMENT.md`.

## Refactoring decisions (Parts 4-5)

- **Build-only dependencies**: `@tailwindcss/vite`, `tailwindcss`, `tw-animate-css` and `shadcn` moved to `devDependencies`; they are used by Vite/CSS tooling, not shipped at runtime. `undici` is a test-only `devDependency`.
- **Shared frontend code**: URL-state parsing/building is centralized in `lib/searchParams` (`useUrlParams`, `parsePageParam`, `parseStringParam`, `parseEnumParam`, `buildSearchParams`, `DEFAULT_PAGE_SIZE`) used by feed, my-ideas and admin params. Query retry policy is `api/queryPolicy.shouldRetryQuery`; debounce and scroll-to-list are `lib/useDebouncedSearchValue` and `lib/useScrollToList`; server field error application is `lib/formErrors.applyOrderedFieldErrors`; profile/auth cache sync is `features/profile/cache`. Keep new features reusing these instead of duplicating logic.
- **Feed request gating**: `useIdeasFeed` accepts `{ enabled }`; `FeedPage` and `MemberProfilePage` enable it only after `useCurrentUser` finishes so the viewer-scoped key does not run once as `visitor` and once as the member. Keep query keys viewer-scoped.
- **Fonts**: only the latin subset is shipped: `src/fonts.css` defines DM Sans and Fraunces variable latin `@font-face` rules, and JetBrains Mono uses `@fontsource/jetbrains-mono/latin-400.css` and `latin-700.css`. Do not reintroduce full fontsource variable/400/700 CSS imports (they add unused subsets and enlarge CSS).
- **Removed UI primitives**: unused shadcn `tabs` component was deleted; `dialog`, `dropdown-menu` and `select` keep only the exports actually used.
