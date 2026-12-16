# Refactoring report

Scope: make IdeaHub clearer and faster without changing behaviour, API contracts, UI or dependencies.
Baseline was captured on commit `0f7e912` before any source change.

## Part 0 - Baseline

### Environment and commands

- Windows 11, PowerShell, JDK/Maven wrapper (`./mvnw`), Node.js + npm, Docker Desktop (PostgreSQL 16 container).
- Backend: `./mvnw clean verify`
- Frontend: `npm run lint`, `npm run build`, `npm test`

### Tests and warnings

| Check | Result |
| --- | --- |
| Backend `./mvnw clean verify` | **103 tests**, 0 failures, 0 errors, 0 skipped; **268.2 s** wall (Maven total 4:19 min), `BUILD SUCCESS` |
| Frontend `npm run lint` (`oxlint`) | 0 errors, **14 warnings** (7 `only-export-components` in `src/routes/router.tsx`, `tabs.tsx:89`, `button.tsx:66`; 5 `react-hooks/incompatible-library` in `IdeaForm.tsx:82`, `ProfilePage.tsx:67`, `DecisionCard.tsx:52`, `CommentItem.tsx:52`, `AddCommentForm.tsx:37`; 2 other non-generated warnings) |
| Frontend `npm run build` | Success, **48.3 s** wall (`vite build` 8.54 s), 2683 modules |
| Frontend `npm test` (`vitest run`) | **48 files / 333 tests**, all passed; **169.51 s** test duration (175.1 s wall) |
| Backend `javac -Xlint:all` | **6 warnings** in 5 files: `UserPrincipal` serialVersionUID + non-transient `List<GrantedAuthority>` field, and serialVersionUID on `BadRequestException`, `ConflictException`, `ForbiddenException`, `NotFoundException` |

### Largest source files (production code, lines)

Backend:

| Lines | File |
| ---: | --- |
| 376 | `idea/repository/IdeaQueryRepositoryImpl.java` |
| 211 | `idea/service/IdeaService.java` |
| 162 | `idea/entity/Idea.java` |
| 152 | `user/service/UserService.java` |
| 142 | `user/entity/User.java` |
| 132 | `comment/service/CommentService.java` |
| 128 | `common/GlobalExceptionHandler.java` |
| 111 | `user/service/AvatarImageProcessor.java` |
| 111 | `idea/controller/AdminIdeaController.java` |
| 103 | `idea/controller/IdeaController.java` |

Frontend (excluding tests and generated `schema.d.ts`):

| Lines | File |
| ---: | --- |
| 268 | `components/ui/dropdown-menu.tsx` |
| 240 | `features/profile/ProfilePage.tsx` |
| 237 | `features/my-ideas/EditIdeaPage.tsx` |
| 212 | `features/comments/CommentItem.tsx` |
| 207 | `features/admin/DecisionCard.tsx` |
| 203 | `features/styleguide/StyleGuidePage.tsx` |
| 192 | `features/ideas/IdeaForm.tsx` |
| 179 | `features/comments/DiscussionCard.tsx` (approx.) |

Largest test files: `FeedPage.test.tsx` (647), `EditIdeaPage.test.tsx` (625), `AdminDashboardPage.test.tsx` (579), `DiscussionCard.test.tsx` (563), `MyIdeasPage.test.tsx` (529), `AdminReviewPage.test.tsx` (529), `ProfilePage.test.tsx` (480), `IdeaDetailPage.test.tsx` (409).

### Methods / components over 40 lines

Backend (production):
- `IdeaQueryRepositoryImpl.findAdminIdeas` - 80 lines
- `IdeaQueryRepositoryImpl.findDetailById` - 51 lines

Frontend (production, 31 occurrences): `ProfilePage` 205, `EditIdeaPage` 181, `StyleGuidePage` 174, `DecisionCard` 172, `IdeaDetailPage` 160, `MyIdeaCard` 143, `AdminIdeaPage` 130, `MemberProfilePage` 129, `JoinPage` 129, `IdeaManagementCard` 129, `MyIdeasPage` 115, `FeedPage` 113, `LoginPage` 111, `ProfilePhotoSection` 108, `FormShowcase` 99, `DiscussionCard` 97, `Header` 84, `AddCommentForm` 79, `RecentCommentRow` 75, `IdeaCard` 75, `AdminIdeasTable` 71, `useToggleVote` 70, `ProposeIdeaPage` 70, `AdminReviewComments` 62, `StatsBar` 57, `RecentCommentsCard` 57, `Footer` 54, `useUpdateIdea` 51, `useIdeaDecision` 42, `Toaster` 41, plus generated/third-party UI wrappers.

### Backend query baseline (seeded volume)

Seeded via a temporary test-only SQL builder (`generate_series`, not committed to production data or main migrations):
**500 users, 10,000 ideas** (7,000 APPROVED, 1,500 PENDING, 750 REJECTED, 750 ARCHIVED), **50,000 votes**, **20,000 comments**. SQL counted with a Hibernate `StatementInspector`; times are MockMvc request wall time (single warm run, ms). `EXPLAIN (ANALYZE)` times are PostgreSQL execution time on the same data.

| Endpoint | SQL statements | Request ms (warm) | Notes |
| --- | ---: | ---: | --- |
| `GET /ideas` (default) | 2 | 49 | 1 data + 1 count; no N+1 |
| `GET /ideas?search=community` | 2 | 112 | 1 data + 1 count |
| `GET /ideas?search=solar garden` | 2 | 122 | 1 data + 1 count |
| `GET /ideas?category=PROJECT` | 2 | 47 | 1 data + 1 count |
| `GET /ideas?sort=popular` | 2 | **964** | 1 data + 1 count; slow popular ordering |
| `GET /ideas?authorId=2` | 2 | 42 | 1 data + 1 count |
| `GET /ideas?page=1&size=50` | 2 | 48 | count constant with page size |
| `GET /ideas/{id}` | 2 | 25 | visibility check + detail query |
| `GET /ideas/{id}/comments` | 3 | 93 | visibility check + page + count |
| `GET /me/ideas` | 3 | 177 | current-user load + page + count |
| `GET /admin/ideas?status=PENDING` | 3 | 97 | current-user load + page + count |
| `GET /admin/ideas?status=APPROVED` | 3 | 96 | |
| `GET /admin/ideas?status=REJECTED` | 3 | 34 | |
| `GET /admin/ideas?status=ARCHIVED` | 3 | 44 | |
| `GET /admin/ideas?status=ALL` | 3 | 82 | |
| `GET /admin/ideas?status=ALL&search=community` | 3 | 133 | |
| `GET /admin/comments` | 3 | 127 | current-user load + page + count |
| `GET /admin/comments?page=1&size=50` | 3 | 141 | count constant with page size |
| `GET /admin/stats` | 5 | 67 | current-user load + 4 counts |
| `GET /users/{id}` | 3 | 88 | user + published count + votes received count |

Observation: none of the listed endpoints has an N+1 query; statement counts are already independent of page size (data + count per page, plus one current-user lookup on authenticated endpoints). The measured backend problem is missing indexes on ordering/filtering and search, not N+1.

`EXPLAIN (ANALYZE, BUFFERS)` execution times (ms):

| Query | Baseline ms | Plan summary |
| --- | ---: | --- |
| feed default data | 10.513 | seq scan ideas -> hash join users -> top-N sort |
| feed default count | 6.964 | seq scan ideas |
| feed search `community` data | 20.882 | seq scan ideas with ILIKE filter |
| feed search `community` count | 10.913 | seq scan ideas |
| feed search `solar garden` data | **53.589** | seq scan ideas with ILIKE filter |
| feed category `PROJECT` data | 13.823 | seq scan ideas + sort |
| feed `sort=popular` data | **586.447** | incremental sort with per-idea votes count bitmap heap scans (subplan repeated; heap blocks for `count(v.id)`) |
| feed author filter data | 0.878 | index scan `ix_ideas_user` |
| idea detail | 0.334 | index scan `ideas_pkey` + count subqueries |
| comments data | 0.235 | index scan `ix_comments_idea` |
| comments count | 0.151 | index scan `ix_comments_idea` |
| my ideas data | 0.546 | index scan `ix_ideas_user` |
| admin ideas PENDING data | 3.243 | seq scan + filter |
| admin ideas ALL data | 13.750 | seq scan + sort by `updated_at` |
| admin ideas search data | 28.016 | seq scans + ILIKE |
| admin comments data | **46.169** | seq scan comments + hash joins + top-N sort by `created_at DESC` |
| admin stats pending count | 0.570 | index? |
| admin stats approved count | 5.738 | seq scan ideas |
| admin stats members count | 0.202 | |
| admin stats votes count | 18.650 | seq scan votes |
| public profile published count | 0.193 | index `ix_ideas_user` |
| public profile votes received | 13.066 | seq scan votes (hash join with author ideas) |

Candidate index experiments (temporary indexes on the baseline schema, `VACUUM ANALYZE` run):
- `votes(idea_id) INCLUDE (id)`: popular feed data **586.4 ms -> 1.1 ms** (index-only scan instead of bitmap heap scans), public profile votes received **13.1 ms -> 0.5 ms**.
- `ideas(status, category, is_featured DESC, published_at DESC, id DESC)`: feed category data **13.8 ms -> 0.6 ms**.
- `ideas(status, created_at ASC, id ASC)` / `ideas(status, updated_at DESC, id DESC)`: admin PENDING data **3.2 ms -> 0.3 ms**; admin APPROVED **0.6 ms**; admin ALL stayed ~12 ms (sequential scan still chosen).
- `comments(created_at DESC, id DESC)`: admin comments data **46.2 ms -> 0.3 ms**.
- `pg_trgm` GIN on `ideas.title` and `ideas.description`: searches with `ILIKE ... ESCAPE '\'` still used seq scan (42.3 ms for `solar garden`, limited by explicit escape clause/planner cost); baseline search `solar garden` data was **> 50 ms (53.6 ms)**.

### Frontend build baseline

Production build (`dist/`, raw / gzip kB):

| Chunk | Raw | Gzip |
| --- | ---: | ---: |
| `vendor-react-*.js` | 340.03 | 106.47 |
| `vendor-*.js` | 317.34 | 101.33 |
| `index-*.js` | 69.64 | 17.88 |
| `index-*.css` | 63.94 | 11.10 |
| `vendor-*.css` | 24.08 | 14.16 |
| `AdminIdeaPage-*.js` (lazy) | 11.43 | 3.61 |
| `AdminDashboardPage-*.js` (lazy) | 10.98 | 3.79 |
| `ProfilePage-*.js` (lazy) | 9.28 | 3.15 |
| `MyIdeasPage-*.js` (lazy) | 7.73 | 2.97 |
| `EditIdeaPage-*.js` (lazy) | 6.01 | 2.25 |
| `keys-*.js` | 4.73 | 1.93 |
| other lazy/shared chunks (each) | 0.10-3.35 | 0.10-1.51 |
| `logo.svg` (public) | 87.99 | - |
| fonts (23 files in `dist/assets`) | 326.17 total | - |

Fonts shipped: 23 files, **326,168 bytes** (DM Sans variable latin + latin-ext woff2; Fraunces variable latin + latin-ext + vietnamese woff2; JetBrains Mono 400/700 latin, latin-ext, greek, cyrillic, vietnamese in woff and woff2). Browsers only fetch the latin woff2 subset actually used: DM Sans latin 36,932 + Fraunces latin 36,444 + JetBrains Mono latin 400/700 woff2 21,168/21,908 = **~116.5 kB** of font transfer; the rest is dead weight in the image/deploy.

### Frontend network baseline

Measured with a temporary test rendering `appRoutes` with a memory router and MSW handlers recording requests (`staleTime: 30_000` as in `src/main.tsx`):

| Navigation step | Requests |
| --- | --- |
| First load of feed `/` | **3 requests**: `GET /api/auth/me`, then **two duplicate** `GET /api/ideas?sort=popular&page=0&size=10` |
| Feed -> detail `/ideas/1` | 2 requests: `GET /api/ideas/1`, `GET /api/ideas/1/comments?page=0&size=10` |
| Detail -> back `/` | 0 requests (within staleTime) |

Duplicate feed request cause: `viewerId` comes from `useCurrentUser()`; while `/auth/me` is loading it uses the guest key and fires the feed query, then resolves to the member id and fires the same query again under the viewer-scoped key. `/auth/me` itself is shared via React Query and not duplicated.

## Part 1 - Backend queries, indexes and transactions

### Findings

- No N+1 query was found on the measured endpoints: statement counts were already constant in page size (2 for public feed/detail, 3 for authenticated/admin/comment pages and `/users/{id}`, 5 for `/admin/stats`). The extra statement on authenticated requests is the `JwtAuthFilter` user lookup, not a lazy load; it is left as-is (constant, required to build the principal).
- Measured bottlenecks were missing ordering/covering indexes, not query fan-out: popular feed 586 ms, admin comments 46 ms, search `solar garden` > 50 ms.

### Changes

- Added `backend/src/main/resources/db/migration/V4__performance_indexes.sql`:
  - Replaced `ix_ideas_feed` with `(status, is_featured DESC, published_at DESC, id DESC)` matching feed order (covers default, category-filtered and search first pages).
  - Replaced `ix_votes_idea` with `(idea_id) INCLUDE (id)` so `COUNT(v.id)` is an index-only scan.
  - Added `ix_ideas_admin_updated (updated_at DESC, id DESC)`, `ix_ideas_admin_status_updated (status, updated_at DESC, id DESC)`, `ix_ideas_admin_pending (status, created_at ASC, id ASC)` for admin moderation lists.
  - Added `ix_comments_admin_created (created_at DESC, id DESC)` for the admin comment timeline.
  - Enabled `pg_trgm` and added `ix_ideas_title_trgm` / `ix_ideas_description_trgm` GIN indexes because the measured 10k-idea search data query exceeded 50 ms (53.6 ms baseline). Kept `ESCAPE '\'` semantics in JPQL unchanged; broad patterns still prefer the sequential plan, while the GIN indexes are available for selective patterns. No index was added for comment counts, my-ideas/author filters or feed category because existing indexes/plans were already sub-millisecond and a dedicated index was not clearly helpful.
- Marked `IdeaService.findVisibleIdea` and `UserService.findUser` `@Transactional(readOnly = true)`; all other read service methods were already annotated and write methods remain short single-table/status-update transactions.
- Checked HikariCP defaults (pool size 10, 30 s connection timeout, 30 min max lifetime): no pool exhaustion or wait was observed; left unchanged.
- Added `QueryCountIntegrationTest` with Hibernate `Statistics` upper bounds for every listed endpoint (including page-size 50 checks and viewer-scoped feed), so future N+1 regressions fail the build.

### Before/after on the seeded volume (500 users / 10,000 ideas / 50,000 votes / 20,000 comments)

`EXPLAIN (ANALYZE)` execution time, baseline -> after V4:

| Query | Before ms | After ms |
| --- | ---: | ---: |
| feed default data | 10.513 | 0.708 |
| feed default count | 6.964 | 2.076 |
| feed search `community` data | 20.882 | 0.580 |
| feed search `community` count | 10.913 | 11.500 |
| feed search `solar garden` data | 53.589 | 2.139 |
| feed category `PROJECT` data | 13.823 | 0.615 |
| feed `sort=popular` data | 586.447 | 1.062 |
| feed author filter data | 0.878 | 0.376 |
| idea detail | 0.334 | 0.284 |
| comments data / count | 0.235 / 0.151 | 0.185 / 0.123 |
| my ideas data | 0.546 | 0.344 |
| admin ideas PENDING data | 3.243 | 0.191 |
| admin ideas ALL data | 13.750 | 0.558 |
| admin ideas search data | 28.016 | 0.586 |
| admin comments data | 46.169 | 0.140 |
| admin stats counts (pending/approved/members/votes) | 0.570 / 5.738 / 0.202 / 18.650 | 0.548 / 2.424 / 0.196 / 8.552 |
| public profile published count / votes received | 0.193 / 13.066 | 0.153 / 0.167 |

MockMvc request timings after V4 (same warm single-run method; statement counts unchanged):

| Endpoint | Before ms | After ms | Statements |
| --- | ---: | ---: | ---: |
| `GET /ideas` default | 49 | 34 | 2 |
| `GET /ideas?search=community` | 112 | 135 | 2 |
| `GET /ideas?search=solar garden` | 122 | 79 | 2 |
| `GET /ideas?category=PROJECT` | 47 | 42 | 2 |
| `GET /ideas?sort=popular` | 964 | 36 | 2 |
| `GET /ideas?authorId=2` | 42 | 34 | 2 |
| `GET /ideas/{id}` | 25 | 25 | 2 |
| `GET /ideas/{id}/comments` | 93 | 94 | 3 |
| `GET /me/ideas` | 177 | 158 | 3 |
| `GET /admin/ideas?status=PENDING` | 97 | 65 | 3 |
| `GET /admin/ideas?status=APPROVED` | 96 | 42 | 3 |
| `GET /admin/ideas?status=REJECTED` | 34 | 31 | 3 |
| `GET /admin/ideas?status=ARCHIVED` | 44 | 31 | 3 |
| `GET /admin/ideas?status=ALL` | 82 | 40 | 3 |
| `GET /admin/ideas?status=ALL&search=community` | 133 | 63 | 3 |
| `GET /admin/comments` | 127 | 80 | 3 |
| `GET /admin/stats` | 67 | 65 | 5 |
| `GET /users/{id}` | 88 | 68 | 3 |

Request timings are noisy on a single run (e.g. search `community` request time is dominated by MockMvc/response size while the SQL plan is 0.58 ms + 11.5 ms count); the plan timings are the reliable before/after signal.

## Part 2 - Clarity and duplication cleanup

### Backend

- Extracted repeated error/validation strings into `common/ApiMessages`; reused them in `SecurityConfig`, `CurrentUser`, `GlobalExceptionHandler`, and the idea/comment/vote/user/avatar services.
- Collapsed duplicate validation-problem handling in `GlobalExceptionHandler` into one `validationProblem` helper.
- `IdeaQueryRepositoryImpl` reduced from 376 to ~263 lines: JPQL select fragments are constants, filter bindings are split into `bindFeedFilters` / `bindMyIdeasFilters` / `bindAdminFilters` / `buildAdminWhere`, row records moved to top-level `FeedRow` / `AdminRow` / `DetailRow`, JPQL mapping moved into `IdeaQueryMapper`, and `PageResponse.of` removes repeated page construction.
- Search escaping moved out of `common/` into package-private `idea/repository/SearchPattern` (single `JPQL_ESCAPE` and `toContainsPattern`).
- Pagination defaults/max size are named constants in `PaginationValidator` and reused by controllers (compile-time constants keep `docs/openapi.json` identical). Avatar cache duration is a named constant in `UserController`; excerpt length is `IdeaSummary.EXCERPT_MAX_LENGTH`.
- Split long service methods with helpers (`IdeaService.canViewPrivateDetails`, `CommentService.findCommentableIdea` / `toAuthor`, `UserService.toUserDto` / `toProfileDto`, `AuthorDto.from`); narrowed `UserService.findUser` to private and removed its redundant transactional proxy; reused message constants and removed stale documentation comments.
- Removed unused repository methods (`CommentRepository.countByIdeaId`, `VoteRepository.existsByUserIdAndIdeaId`).
- Added `serialVersionUID` to the four common exception classes and `UserPrincipal`; `UserPrincipal.getAuthorities()` now builds the single authority from the role instead of storing a non-serializable field. `javac -Xlint:all` on all main sources: **0 warnings** (was 6).

### Frontend

- Extracted shared `orderedFieldErrors` helper in `lib/formErrors` (with unit tests) and removed the duplicated `FIELD_ORDER` loops in profile, idea and join forms; extracted `RejectionReasonNotice` shared by detail, my-ideas and edit pages; extracted `CategorySelectField` and `useProfileDetailsForm` from oversized components.
- Split oversized components into focused files (`EditIdeaPage` → `EditIdeaNotice` + `useEditIdeaForm`, `CommentItem` → `CommentEditForm`, `AdminReviewComments` → `AdminCommentRow`, `DecisionCard` → `DecisionActions`). `ProfilePage` 240 → 76 lines, `EditIdeaPage` 237 → 148, `CommentItem` 212 → 147, `DecisionCard` 207 → 157, `IdeaForm` 192 → 156, `IdeaDetailPage` 188 → 172, `MyIdeaCard` 162 → 146. Form counter/schema limits are named constants in `lib/fieldLimits.ts` (title 120, description 5000, comment 1000, bio 500, full name 100, rejection reason 500).
- No commented-out code, `any`, `console.*` or unused imports found; no UI text, classes or behaviour changed.

### Checks after Part 2

| Check | Result |
| --- | --- |
| Backend `./mvnw clean verify` | **104 tests**, 0 failures/errors/skipped, `BUILD SUCCESS` (144.3 s) |
| Backend `javac -Xlint:all` | **0 warnings** (6 baseline) |
| Frontend `npm run lint` | 0 errors, 14 warnings (unchanged baseline warnings, owned by Part 4) |
| Frontend `npm run build` | Success (2.28 s) |
| Frontend `npm test` | **49 files / 338 tests** passed (5 new `formErrors` tests) |

## Part 3 - Backend Docker image

### Changes

- `backend/Dockerfile` build stage copies `pom.xml` first and runs `mvn -B -ntp dependency:go-offline` before copying `src`, then `mvn -B -ntp -DskipTests package` and `java -Djarmode=tools -jar ... extract --layers --launcher`.
- Runtime stage uses the extracted Spring Boot layers in order: `dependencies` (65.1 MB), `spring-boot-loader` (696 kB), `snapshot-dependencies` (4.1 kB), `application` (672 kB); entrypoint `java org.springframework.boot.loader.launch.JarLauncher`.
- Non-root system user `app` (uid/gid 999) owns `/app` and `/data/avatars`; image sets `USER app`. Verified `/data/avatars` is writable by `app` without a volume and with a fresh named volume. The pre-existing root-owned `ideahub_avatar_data` volume was one-time migrated to `app:app` with a root one-off container so it is writable too.
- `ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0"` makes the JVM container-aware: default ergonomic max heap was 1.68 GiB (25% of the 6.71 GiB container memory), now 5.04 GiB (75%).

### Measurements

| Metric | Before | After |
| --- | ---: | ---: |
| Image size (`ideahub-backend`) | 580 MB (580,402,780 bytes) | 582 MB (581,573,129 bytes) |
| Layers | 9 | 12 |
| Cold first start to `/api/actuator/health` 200 | 60.2 s (first disk-cold run) | 23.8 s (included V4 migration: 0.124 s) |
| Warm start to health 200 (DB already migrated) | 20.9 s (20.4 s + 20.9 s runs) | 23.1 s |
| Idle memory (`docker stats`, after 8 s) | 378-389 MiB (386-389 MiB warm) | 353-385 MiB (353 first, 385 warm) |
| `java -XX:+PrintFlagsFinal` MaxHeapSize | 1,803,550,720 (25%) | 5,406,457,856 (75%) |
| No-op `docker compose build backend` with cache | - | 8 s (all build layers cached) |

The cold baseline start (60.2 s) was the first read of the old 30-hour-old image layers; warm runs are the fair comparison and show startup time within noise (around 21-23 s on this Windows Docker host), with idle memory in the same ~350-390 MiB range. The image is ~1.2 MB larger because extracted classes are stored uncompressed, but runtime updates now only replace the `application` layer (~672 kB) and loader/platform layers stay cached instead of a single 65 MB jar layer. Kept: layered jars (build/cache and deploy efficiency), non-root user (security), and container-aware heap sizing (uses the container memory limit instead of the JVM's 25% default).

## Part 4 - Frontend structure, dead code and types

### Dead code and dependencies

- Ran `npx knip` and `npx depcheck` without adding them to `package.json`. Repo-wide unused scan drove these removals:
  - Deleted unused shadcn component `src/components/ui/tabs.tsx`.
  - Trimmed generated-then-unused shadcn exports/functions: `buttonVariants` unexported; `dialog.tsx` now exports only the six used parts (portal/overlay internal); `dropdown-menu.tsx` keeps only menu/content/item/trigger; `select.tsx` keeps only select/content/item/trigger/value (scroll buttons internal); removed the unused `IdeaCardSkeleton` re-export from `skeletons/index.ts` (file still used by `ListSkeleton`).
  - Unexported module-private helpers/types: `isClientApiError`, `AdminUrlParams`, `ServerErrorOptions`, plus earlier `AvatarSize`, `FormFieldHelpers`, `PageHeroTone`, `IdeaDecisionAction`, `CurrentUser`, `avatarErrorMessage`.
- `depcheck` reported `shadcn`, `tailwindcss`, `tw-animate-css` as unused because they are referenced from CSS/Vite config; kept them and moved `@tailwindcss/vite`, `tailwindcss`, `tw-animate-css` and `shadcn` to `devDependencies` (build-only). `next-themes` is used by `components/ui/sonner.tsx` and kept.
- `undici` was imported by two test files (`src/api/client.test.ts`, `src/features/profile/ProfilePage.test.tsx`) as an undeclared transitive dependency. An attempt to use jsdom/node globals failed (Vitest cannot read bytes from jsdom `File` for MSW uploads), so `undici@^7.30.5` is now declared in `devDependencies` only; tests are unchanged. Lockfile diff is 1 line for `undici` plus the dev/dependency flag moves.
- Remaining `as` casts are only in `api/client.ts` (`undefined as T` for 204 and `data as T` after JSON parsing, both explained with comments) and generated `schema.d.ts`; no `any`, unexplained non-null assertions or type casts remain in source. Fixed `document.getElementById("root")!` with an explicit null check in `main.tsx`.

### Shared hooks and helpers (with tests)

- `lib/searchParams.ts` (`useUrlParams`, `parsePageParam`, `parseStringParam`, `parseEnumParam`, `toSearchParams`, `buildSearchParams`, `DEFAULT_PAGE_SIZE`) + `searchParams.test.tsx`: `feedParams`, `myIdeasParams` and `adminParams` now share URL parsing/building; removed `MY_IDEAS_PAGE_SIZE`/`ADMIN_PAGE_SIZE` duplicates and casts.
- `api/queryPolicy.ts` (`shouldRetryQuery`) + test: replaced duplicated retry functions in all 10 query hooks (`useIdeasFeed`, `useIdea`, `useMyIdeas`, `useAdminIdeas`, `useAdminComments`, `useAdminStats`, `useProfile`, `useComments`, `useMember`) and QueryClient defaults in `main.tsx`.
- `lib/useDebouncedSearchValue.ts` (300 ms) + test: shared by `FeedToolbar` and `IdeaManagementCard`.
- `lib/useScrollToList.ts` + test: shared by `FeedPage` and `MyIdeasPage`.
- `lib/formErrors.ts`: added `applyOrderedFieldErrors` (tested) and used it in `IdeaForm`, `useProfileDetailsForm` and `JoinPage` to remove repeated server-error loops/focus logic.
- `profile/cache.ts` (`updateProfileCaches`, `removeAvatarFromCaches`, `invalidateProfileDependentQueries`) + `cache.test.ts`: shared by `useUpdateProfile`, `useUploadAvatar`, `useRemoveAvatar`; optimistic idea cache updates now use type guards instead of casts in `ideas/cache.ts`.

### Component splits and lint fixes

- Fixed all 14 baseline lint warnings: replaced `watch(...)` with `useWatch({ control, name })` in `IdeaForm`, `CommentEditForm`, `AddCommentForm`, `useProfileDetailsForm`, `DecisionCard` (5 `react-hooks/incompatible-library`); moved lazy route imports to `routes/lazyPages.ts` and trimmed UI exports (removed `react/only-export-components` warnings).
- Split components over ~150 lines: `IdeaForm` 163 → `IdeaFormFields` (113 + 78); `IdeaDetailPage` 174 → `IdeaDetailArticle` (71 + 137); `DecisionCard` 149 → `useRejectReasonForm` (134 + 42); `MyIdeaCard` 154 → `MyIdeaActions` (58 + 117); `MemberProfilePage` 152 → `MemberProfileHeader` (117 + 58); `AdminIdeaPage` 150 → `AdminIdeaSummaryCard` (78 + 85); `StyleGuidePage` 203 → `StyleGuideLayoutShowcase` (118 + 107).

### Checks after Part 4

| Check | Result |
| --- | --- |
| Frontend `npm run lint` | **0 errors, 0 warnings** (14 baseline warnings) |
| Frontend `npm run build` | Success (`tsc -b && vite build`, 5.20 s) |
| Frontend `npm test` | **54 files / 356 tests** passed (49 / 338 before; +18 tests in 5 new test files) |
| `npx knip` | Only generated `src/api/schema.d.ts` false positives remain |

## Part 5 - Frontend performance

### Fonts

- Replaced the full `@fontsource-variable/{dm-sans,fraunces}` CSS imports with `src/fonts.css`, defining only the latin variable `@font-face` rules (same families, weights and `unicode-range` as the package latin entries), and replaced the full JetBrains Mono CSS with `@fontsource/jetbrains-mono/latin-400.css` and `latin-700.css`. The latin subset includes accented Latin-1 characters used by the UI; latin-ext, Vietnamese, Greek and Cyrillic subsets are no longer shipped. Prompt uses DM Sans variable (all weights in one file), Fraunces variable, and JetBrains Mono 400/700 (the only mono weights used).
- Bytes: `dist/assets` fonts **23 files / 326,168 bytes → 6 files / 172,156 bytes**, saving **154,012 bytes (-47.2%)** and 17 emitted files. The font-face CSS also dropped from the 24.08 kB `vendor-*.css` (+56.16 kB app CSS) to a single 57.24 kB CSS file, saving a further ~23 kB raw / ~14 kB gzip. Browser transfer of the actually used latin woff2 files was already ~116.5 kB and stays ~116.5 kB (the removed subsets were only dead deployment weight, since `unicode-range` prevented browsers from fetching them); gzip of the CSS improves by ~14 kB.

### Bundle

- Root cause found: `vite.config.ts` used a catch-all manual chunk (`if (id.includes("node_modules")) return "vendor"`), which forced every dependency—including Zod, React Hook Form, Radix Dialog, Sonner and all icons—into the initial `vendor` chunk, even when only lazy routes used them. Removed the catch-all (React/ReactDOM/scheduler/React Router/TanStack keep their `vendor-react` chunk) and moved `LoginPage`, `JoinPage` and `IdeaDetailPage` to the existing lazy route mechanism; the dev-only `StyleGuidePage` is now a `DEV`-only lazy route so it is tree-shaken out of production.
- Icon imports are already named imports from `lucide-react` (no barrel/namespace imports blocking tree-shaking); no change needed.
- Initial load (assets referenced by `dist/index.html`, raw / gzip kB):

| Resource | Before Part 5 | After Part 5 |
| --- | ---: | ---: |
| Main `index-*.js` | 70.95 / 18.36 | 150.61 / 47.23 |
| `vendor-react-*.js` | 340.03 / 106.47 | 351.97 / 108.83 |
| `vendor-*.js` (all remaining deps) | 317.35 / 101.34 | split; largest shared `useDocumentTitle-*.js` 71.39 / 24.31 |
| CSS (`index` + `vendor`) | 80.24 / 24.40 | 57.24 / 10.41 |
| Other initial chunks | 6.25 / 2.83 | 5.56 / 3.03 |
| **Initial JS + CSS total** | **814.82 / 253.40** | **636.78 / 193.81** |

- Initial payload drops ~178 kB raw / ~59.6 kB gzip (~22% raw, ~23.5% gzip). Lazy-only chunks now deferred until needed: Zod/forms chunk ~125 kB (`fieldLimits-*.js`), `IdeaDetailPage-*.js` 12.95 kB, `ConfirmDialog-*.js` 8.33 kB, `LoginPage`/`JoinPage` ~2.3 kB each. CSS remained one 57.24 kB file (tailwind/shadcn processing unchanged).

### Network

- Duplicate feed request removed: `FeedPage` and `MemberProfilePage` now wait for `useCurrentUser()` to finish (`enabled: !authLoading` on `useIdeasFeed`) before enabling the viewer-scoped feed query. Previously the query ran once under the guest `visitor` key and again under the member id after `/auth/me` resolved.
- Measured with a temporary MSW request-recording test (removed afterwards) rendering `appRoutes` with `staleTime: 30_000`:

| Navigation step | Before | After |
| --- | --- | --- |
| First load of feed `/` (authenticated) | 3 requests: `GET /api/auth/me` + **2×** `GET /api/ideas?...` | 2 requests: `GET /api/auth/me` + 1× `GET /api/ideas?...` |
| Feed -> detail `/ideas/1` | `GET /api/ideas/1`, `GET /api/ideas/1/comments?...` | unchanged |
| Detail -> back `/` | 0 requests (within `staleTime`) | 0 requests |

- `/auth/me` remains a single shared query (5 min `staleTime`); default 30 s `staleTime` and per-query settings were left alone because measurements showed no refetch on back navigation, and optimistic/invalidation paths are unchanged. Added `FeedPage` regression test asserting one feed request after a delayed authenticated `/auth/me`.
- Removed the unmeasured `useMemo` from the shared `useUrlParams` hook (URL parsing is trivial; no measured render reason).

### Rendering and nginx

- Rendering review found no missing keys (list keys already use stable `idea.id` with an index fallback), no memoized children defeated by new object/function props, and no measured repeated work in the long idea lists; no `memo`/`useMemo`/`useCallback` wrappers added.
- `frontend/nginx.conf` verified unchanged: gzip covers HTML, JS (`application/javascript`, `text/javascript`), CSS, JSON, SVG and XML; woff2 is intentionally not gzipped because it is already compressed; hashed `/assets/` files are served with `expires 1y` + `Cache-Control: public, immutable`; `/index.html` is `no-cache`; security headers are present in each location block.

### Checks after Part 5

| Check | Result |
| --- | --- |
| Frontend `npm run lint` | 0 errors, 0 warnings |
| Frontend `npm run build` | Success (`tsc -b && vite build`, 1.88 s) |
| Frontend `npm test` | **54 files / 357 tests** passed (356 after Part 4 + 1 new feed-request regression test) |

## Part 6 - Verification and documentation

### Final checks

| Check | Result |
| --- | --- |
| Backend `./mvnw clean verify` | **104 tests**, 0 failures/errors/skipped, `BUILD SUCCESS` (1:44) |
| Backend `javac -Xlint:all` (main sources) | 0 warnings (Part 2 state; unchanged since) |
| Frontend `npm run lint` | 0 errors, 0 warnings |
| Frontend `npm run build` | Success (1.88 s) |
| Frontend `npm test` | **54 files / 357 tests** passed |
| `docker compose up --build -d` | Backend and frontend images rebuilt; all three containers running (`ideahub-backend-1`, `ideahub-db-1` healthy, `ideahub-frontend-1`) |
| Smoke test `scripts/smoke-test.ps1 -Base http://localhost:8082/api` (admin credentials from `.env`) | **Passed: 100, Failed: 0** |
| Live `/api/v3/api-docs` vs `docs/openapi.json` (ignoring `servers`) | **Identical** |
| `npm run api:types` | `src/api/schema.d.ts` **unchanged** (`git diff --exit-code` clean) |
| Protected files (`compose.yaml`, `.env`, `scripts/`, `docs/openapi.json`) | Untouched (`git status` clean for them) |

### Documentation updated

- `docs/REFACTORING-REPORT.md`: baseline Parts 0-1, changes and measurements Parts 2-5, final verification Part 6 and suggestions below.
- `backend/AGENTS.md` and `backend/ASSUMPTIONS.md`: query-count regression rules, shared message constants, read-only transactions, Flyway V4 immutability, layered/non-root/container-aware Docker rules, and runtime deployment notes.
- `frontend/AGENTS.md` and `frontend/ASSUMPTIONS.md`: shared hooks/components rule, query/request regression rules, lazy route/font/vendor-chunk rules, devDependency decisions, feed request gating and removed UI primitives.

## Suggestions (require an owner decision; not changed here)

1. **Server-side caching / HTTP cache headers for public read endpoints**: the SPA now avoids duplicate requests and caches client-side (`staleTime` 30 s default, `/auth/me` 5 min), but the API still computes every public feed/detail request. If traffic grows, consider a short `Cache-Control`/ETag policy or server-side cache for anonymous feed/detail responses; this changes HTTP behavior and needs an explicit decision.
2. **Generated DTO nullability**: many generated DTO fields are optional even though the backend always returns them (for example `id`, `title`, `createdAt`). Changing the OpenAPI annotations to mark them required would remove `??` fallbacks and index keys, but changes the published contract and generated types.
3. **Test-only `undici` dependency**: `undici` is declared in `devDependencies` only because jsdom `FormData`/`File` are from a different realm than the MSW/intercepted fetch. If a future MSW/Vitest/jsdom version handles uploads with built-in globals, this dependency can be removed; no runtime dependency was added.
4. **Search query performance**: `pg_trgm` GIN indexes are in place, but broad patterns with `ESCAPE '\'` still choose sequential plans in some cases. Re-evaluating ILIKE escaping / trigram threshold is a query/API behavior change and was left alone because measured search plans on 10k ideas were already fast enough for this refactor.
5. **Fonts / CSS further trimming**: latin-only fonts and CSS are now shipped; removing the `.woff` fallback files would save another ~55 kB of deployment bytes but would drop legacy-format fallback for browsers without woff2 (behaviour/design risk). Left as-is.
6. **Existing avatar volume ownership on other deployments**: fresh volumes inherit the image's `app` user, but pre-existing root-owned volumes need a one-time `chown -R app:app /data/avatars`. Add this to deployment notes/runbook if other environments already have volumes; `compose.yaml` was intentionally not touched.
