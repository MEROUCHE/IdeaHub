# IdeaHub Backend — Assumptions & Decisions Log

This file records every owner decision and implementation assumption beyond or clarifying the baseline specification in `IdeaHub Backend Implementation Plan and Agent Instructions.md`. They override the plan where they differ.

## 1. DTOs & JSON Serialization

- **`ProfileDto`**: Contains all `UserDto` fields (`id`, `username`, `email`, `fullName`, `role`, `avatarUrl`) plus `bio` and `createdAt`. `avatarUrl` is computed (see section 8).
- **`AuthorDto`**: Contains `id`, `username`, `fullName`, `avatarUrl` (computed, see section 8). `fullName` is `null` when the user has not set one.
- **`AdminIdeaSummary`**: Contains `id`, `title`, `category`, `status`, `isFeatured`, `rejectionReason`, `author` (`id`, `username`, `fullName`, `avatarUrl` — no `email`), `createdAt`, `publishedAt`, `updatedAt`, `voteCount`, and `commentCount`.
- **`AdminCommentDto`** (`GET /admin/comments`): Contains all `CommentDto` fields (`id`, `content`, `author`, `createdAt`, `updatedAt`) plus `ideaId`, `ideaTitle`, and `ideaStatus`.
- **`AdminStatsDto`** (`GET /admin/stats`): `pendingIdeas` counts ideas with status `PENDING`; `publishedIdeas` counts ideas with status `APPROVED`; `members` counts users with role `MEMBER` (the admin account is not counted); `totalVotes` counts every row in `votes`.
- **Vote response DTO**: `PUT /ideas/{id}/vote` and `DELETE /ideas/{id}/vote` return `{ "ideaId": ..., "voteCount": ..., "hasVoted": ... }`.
- **Boolean JSON property names**: Serialized JSON property names are explicitly `isFeatured` and `hasVoted` (not `featured` or `voted`).
- **No sensitive fields in responses**: DTOs never expose `passwordHash`. `email` is only returned for the caller's own user/profile; author DTOs expose `id`, `username`, `fullName`, and `avatarUrl` only.
- **Page responses**: `{ content, page, size, totalElements, totalPages }`.
- **Errors**: RFC 7807 `ProblemDetail` with `status`, `title`, `detail`; validation errors add an `errors` object mapping fields to messages.

## 2. Idea & Comment Lifecycle

- **Categories**: `PROJECT`, `EVENT`, `EDUCATION`, `COMMUNITY`, `OTHER` only (enum plus database check constraint). V2 migration replaces the old constraint and maps existing `IMPROVEMENT` rows to `OTHER`.
- **New ideas**: Created with status `PENDING`; only the admin can approve or reject.
- **Withdrawing an idea (`DELETE /ideas/{id}`)**:
  - On a `PENDING` or `REJECTED` idea: permanently deletes the row and returns `204 No Content`.
  - On an `APPROVED` idea: transitions the idea to `ARCHIVED` (sets `isFeatured = false`) and returns `204 No Content`.
  - On an already `ARCHIVED` idea: returns `409 Conflict`.
- **Archived is terminal**: `ARCHIVED` ideas cannot be edited, approved, rejected, pinned, or archived again. Creating new votes or comments on an `ARCHIVED` idea returns `409 Conflict`. Withdrawing a vote and editing or deleting an existing comment remain allowed.
- **Editing (BR13/BR14)**: Editing a `REJECTED` idea moves it back to `PENDING` and clears the rejection reason. Editing an `APPROVED` idea moves it back to `PENDING` and clears `isFeatured`. Editing an `ARCHIVED` idea returns `409 Conflict`.
- **Rejection (BR12)**: Rejecting requires a non-blank reason of at most 500 characters (`400` when missing, `409` when the idea is not `PENDING`).
- **`published_at`**: Set the first time an idea is approved; later approvals do not overwrite it. It stays `null` for ideas that have never been approved.
- **Pin / unpin idempotency**: `POST /admin/ideas/{id}/pin` and `POST /admin/ideas/{id}/unpin` are idempotent (`200 OK` if already in the requested state) and return `409 Conflict` if the idea status is not `APPROVED`. Only approved ideas can be featured (database check constraint plus service check).
- **Comment visibility (`GET /ideas/{id}/comments`)**: Mirrors `GET /ideas/{id}` visibility — publicly accessible only when the idea is `APPROVED`; accessible to the idea owner and `ADMIN` for non-approved statuses; returns `404 Not Found` to everyone else.
- **Comment editing/deletion**: Only the comment author may edit. The author or an `ADMIN` may delete. Deleting/editing an existing comment on an `ARCHIVED` idea remains allowed.

## 3. Ownership, 404 vs 403

- **Only approved ideas are public (BR04)**: Public queries and detail only expose `APPROVED` ideas. Non-approved ideas are visible to their owner and to `ADMIN`; everyone else receives `404 Not Found`.
- **Non-owner `PUT` / `DELETE` on `/ideas/{id}`**: Returns `404 Not Found` if the idea is not visible to that caller (i.e. not `APPROVED`), and `403 Forbidden` if it is a public `APPROVED` idea. An `ADMIN` who is not the idea owner also receives `403 Forbidden` on edit/delete.
- **Own content only (BR08)**: Members edit/withdraw only their own ideas and edit only their own comments. `ADMIN` may delete any comment but may not edit another member's comment (`403`).
- **Admin-only routes (BR09)**: `/admin/**` requires `ROLE_ADMIN`; visitors receive `401 Unauthorized` and members receive `403 Forbidden`.

## 4. Votes

- **Authenticated only (BR05)**: Only authenticated users can vote or comment; visitors receive `401`.
- **One vote per user per idea (BR06)**: Enforced by the unique constraint `(user_id, idea_id)`.
- **Idempotent voting**: `PUT /ideas/{id}/vote` is idempotent and always returns the current `voteCount` with `hasVoted = true`. The insert uses a native `INSERT ... ON CONFLICT (user_id, idea_id) DO NOTHING`, so concurrent requests never create duplicates or fail.
- **Withdrawing a vote (BR07)**: `DELETE /ideas/{id}/vote` is idempotent and always returns the current `voteCount` with `hasVoted = false`, including when no vote exists.
- **Votable statuses**: Ideas that are missing, `PENDING`, or `REJECTED` return `404`. `PUT` on `ARCHIVED` returns `409`; `DELETE` on `ARCHIVED` is allowed.
- **Self-voting**: The idea's author may vote on their own idea.

## 5. Sorting, Pagination & Validation

- **Pagination & query validation**: All paged endpoints share `page` (default `0`, min `0`) and `size` (default `10`, min `1`, max `50`). Invalid values (`page < 0`, `size < 1`, `size > 50`, unknown `sort`, unknown `category`, unknown `status`) return `400 Bad Request` without silent clamping.
- **Feed order (BR11)**: Only `APPROVED` ideas. `isFeatured DESC` always comes first, then:
  - `recent` (default): `publishedAt DESC, id DESC`.
  - `popular`: vote count `DESC`, then `publishedAt DESC, id DESC`.
- **Feed search/category**: `search` is trimmed; blank values are ignored; matching is case-insensitive against title or description with `%` and `_` escaped. `category` is an exact enum match.
- **`GET /me/ideas`**: Returns all statuses (including `ARCHIVED`) when `status` is omitted, sorted by `createdAt DESC, id DESC`.
- **`GET /admin/ideas`**: `status` accepts `PENDING`, `APPROVED`, `REJECTED`, `ARCHIVED`, or `ALL` (case-insensitive; default `PENDING`). `PENDING` ideas are sorted by `createdAt ASC, id ASC` (oldest first); all other values, including `ALL`, are sorted by `updatedAt DESC, id DESC`. The optional `search` parameter is trimmed, blank values are ignored, and matching is case-insensitive against the idea title, author username, or author full name, with `%` and `_` escaped to match literally; it combines with `status`.
- **Comments**: Returned oldest first (`createdAt ASC, id ASC`) and paginated with the shared rules.
- **Excerpt calculation (`IdeaSummary.excerpt`)**: First 200 characters of the trimmed description; if the trimmed description exceeds 200 characters, truncate to 200 characters and append ASCII `"..."`.
- **`PUT /profile`**: `username` is required; `fullName` and `bio` are optional. Sending `null` or a blank string clears them. The request no longer has an `avatarUrl` field; an unknown `avatarUrl` property is ignored (external URLs are not supported).
- **Text normalization**: Passwords are never trimmed. Other string inputs are trimmed before validation and persistence. Usernames preserve the caller's casing while uniqueness checks and login matching are case-insensitive (`lower(username)`). Emails are stored in lowercase.
- **Role on registration (BR02)**: `POST /auth/register` ignores any `role` field in the request and always creates a `MEMBER`.

## 6. Security, Configuration & Documentation

- **CSRF disabled**: Auth uses a `SameSite=Lax` `httpOnly` cookie and all state-changing endpoints require JSON payloads, so browser form-based CSRF does not apply. CSRF protection is therefore disabled in `SecurityConfig`.
- **Public endpoints**: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /ideas`, `GET /ideas/*`, `GET /ideas/*/comments`, `GET /users/**`, the actuator health endpoint, and the OpenAPI/Swagger paths are public. Everything else requires authentication; `/admin/**` requires `ROLE_ADMIN`. Public GETs still read the cookie when present to compute `hasVoted`.
- **Auth cookie**: `ideahub_token`, `httpOnly`, `SameSite=Lax`, path `/`; `Secure` follows `COOKIE_SECURE`.
- **Compose & environment**: `compose.yaml` binds PostgreSQL and the backend on localhost only for development and passes `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `COOKIE_SECURE`, and `JWT_EXPIRATION_MINUTES`. The database host port may be `5433` instead of `5432` if the default port is taken. `.env` is git-ignored and holds local placeholder values only.
- **Dev profile (`application-dev.yml`)**: Provides dev-only defaults for `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` for convenient local IDE runs.
- **`AdminSeeder`**: Fails startup only when no `ADMIN` user exists in the database and any of `ADMIN_USERNAME`, `ADMIN_EMAIL`, or `ADMIN_PASSWORD` is missing/blank. If an `ADMIN` user already exists, missing `ADMIN_*` env vars are skipped silently.
- **OpenAPI (Phase 5)**: springdoc serves the spec at `/api/v3/api-docs` and Swagger UI at `/api/swagger-ui.html`. A global cookie apiKey security scheme named `ideahub_token` describes authentication; both documentation paths are public.

## 7. Package Layout

- **By feature**: See section 9 for the current package-by-feature layout, the full class-to-package mapping and the placement rules. The earlier layer-first regrouping (`controller`, `service`, `repository`, `entity`, `dto` at the base package) was superseded; nothing remains in those base packages.
- **Tests**: Test classes remain in `com.cscc.ideahub`; only their imports changed.

## 8. Profile Photos & Public Profiles

- **Uploads only**: Profile photos are uploaded with `POST /profile/avatar` (multipart part named `file`). External avatar URLs were removed by migration V3, which drops `users.avatar_url`; `PUT /profile` no longer accepts `avatarUrl` and ignores it as an unknown property.
- **Accepted formats**: JPEG and PNG only. The type is detected by decoding the bytes with `ImageIO`; file names and declared content types are never trusted. GIF, WebP, SVG, BMP, undecodable data, text files renamed to `.png` and empty files return `400`.
- **Size limit**: `spring.servlet.multipart.max-file-size=2MB` and `max-request-size=3MB`; files above 2 MB return `413` (the handler also enforces the limit before decoding so the behaviour is testable without the servlet parser). nginx allows 3 MB request bodies for the same reason.
- **Dimensions**: minimum 64x64, maximum 4096x4096. The dimensions are read from the image header before the full decode to protect against decompression bombs; violations return `400`.
- **Stored result**: Thumbnailator applies the EXIF orientation, centre-crops to a square, resizes to 256x256, flattens transparency on a white background and writes a JPEG at quality 0.85. Thumbnailator's published Maven coordinates are `net.coobird:thumbnailator` (0.4.20), not `com.coobird`; it is the only image dependency added.
- **Storage**: files are written under `app.avatar.dir` (`AVATAR_DIR`, default `./data/avatars`, created at startup) as `<userId>-<uuid>.jpg`. The server never uses a client-provided name. Every resolved path is normalized and must stay inside the base directory (`400` otherwise); `DELETE` ignores missing files.
- **Serving**: `GET /users/{id}/avatar` is public and returns `image/jpeg` with `Cache-Control: public, max-age=31536000, immutable` and an ETag (the stored file name). It returns `404` when the user or photo does not exist.
- **`avatarUrl`**: computed as `<context-path>/users/{id}/avatar?v=<avatar_updated_at epoch millis>`, or `null` when there is no photo. `UserDto`, `ProfileDto`, `AuthorDto` and `PublicProfileDto` expose it. Feed, detail and admin author queries fetch `avatar_updated_at` in the same query (no N+1).
- **Replacement and deletion**: uploading replaces the photo and deletes the previous file after the new one is saved. `DELETE /profile/avatar` is idempotent (`204`) and clears both avatar columns.
- **Public profiles**: `GET /users/{id}` is public and returns `id`, `username`, `fullName`, `bio`, `avatarUrl`, `role`, `memberSince` (`createdAt`), `publishedIdeas` (count of `APPROVED` ideas) and `votesReceived` (votes on `APPROVED` ideas). Email and other private fields are never exposed; unknown users return `404`.
- **Feed author filter**: `GET /ideas?authorId=<positive id>` returns only that author's approved ideas and combines with `search`, `category`, `sort`, `page` and `size`; featured ideas still come first. Zero, negative and non-numeric values return `400`. The existing feed query is reused.
- **Docker volume**: `compose.yaml` mounts the named `avatar_data` volume at `/data/avatars` and sets `AVATAR_DIR=/data/avatars`. Backups must include this volume together with `db_data` (the real name is `<compose-project>_avatar_data`, e.g. `ideahub_avatar_data`).

## 9. Package Layout: By Feature, Layers Inside

- **Rule**: packages are grouped by FEATURE (`user`, `idea`, `vote`, `comment`, `stats`), and each feature has only the layer subfolders it needs: `controller`, `service`, `repository`, `entity`, `dto`. Do not go back to layer-first packages (`controller/`, `service/`, ... at the base package) and do not create cross-feature layer packages.
- **Unchanged**: `IdeaHubApplication` stays at the root; `config/`, `security/` and `common/` keep their current contents. `common/` holds only code shared by several features or by the framework (errors, page response, pagination, text normalisation, avatar URL resolver).
- **Test classes** stay in `com.cscc.ideahub`; only their imports change.
- **Helper placement**: `IdeaSort` lives in `idea/dto` because it is the typed value of the feed's `sort` request parameter and is used by the controller, service and query repository. `AdminIdeaStatusFilter` lives in `idea/controller` because `AdminIdeaController` is its only consumer.
- **`AvatarUrlResolver`** stays in `common` because `user` produces avatar URLs while `idea` and `comment` consume them.

Full class-to-package mapping (the 69 main classes, including the 18 that do not move):

| Package | Classes |
| --- | --- |
| `com.cscc.ideahub` | `IdeaHubApplication` |
| `com.cscc.ideahub.config` | `AdminSeeder`, `AppProperties`, `OpenApiConfig`, `SecurityConfig` |
| `com.cscc.ideahub.security` | `CurrentUser`, `JwtAuthFilter`, `JwtService`, `UserPrincipal` |
| `com.cscc.ideahub.common` | `AvatarUrlResolver`, `BadRequestException`, `ConflictException`, `ForbiddenException`, `GlobalExceptionHandler`, `NotFoundException`, `PageResponse`, `PaginationValidator`, `TextNormalization` |
| `com.cscc.ideahub.user.controller` | `AuthController`, `ProfileController`, `UserController` |
| `com.cscc.ideahub.user.service` | `UserService`, `AvatarService`, `AvatarStorage`, `AvatarImageProcessor` |
| `com.cscc.ideahub.user.repository` | `UserRepository` |
| `com.cscc.ideahub.user.entity` | `User`, `Role` |
| `com.cscc.ideahub.user.dto` | `UserDto`, `ProfileDto`, `PublicProfileDto`, `AuthorDto`, `LoginRequest`, `RegisterRequest`, `UpdateProfileRequest` |
| `com.cscc.ideahub.idea.controller` | `IdeaController`, `MyIdeasController`, `AdminIdeaController`, `AdminIdeaStatusFilter` |
| `com.cscc.ideahub.idea.service` | `IdeaService` |
| `com.cscc.ideahub.idea.repository` | `IdeaRepository`, `IdeaQueryRepository`, `IdeaQueryRepositoryImpl` |
| `com.cscc.ideahub.idea.entity` | `Idea`, `IdeaStatus`, `Category` |
| `com.cscc.ideahub.idea.dto` | `IdeaSummary`, `IdeaDetail`, `MyIdeaSummary`, `AdminIdeaSummary`, `IdeaRequest`, `RejectIdeaRequest`, `IdeaSort` |
| `com.cscc.ideahub.vote.controller` | `VoteController` |
| `com.cscc.ideahub.vote.service` | `VoteService` |
| `com.cscc.ideahub.vote.repository` | `VoteRepository` |
| `com.cscc.ideahub.vote.entity` | `Vote` |
| `com.cscc.ideahub.vote.dto` | `VoteResponse` |
| `com.cscc.ideahub.comment.controller` | `CommentController`, `AdminCommentController` |
| `com.cscc.ideahub.comment.service` | `CommentService` |
| `com.cscc.ideahub.comment.repository` | `CommentRepository` |
| `com.cscc.ideahub.comment.entity` | `Comment` |
| `com.cscc.ideahub.comment.dto` | `CommentDto`, `CommentRequest`, `AdminCommentDto` |
| `com.cscc.ideahub.stats.controller` | `AdminStatsController` |
| `com.cscc.ideahub.stats.service` | `AdminStatsService` |
| `com.cscc.ideahub.stats.dto` | `AdminStatsDto` |

Cross-feature rules that follow from the mapping:

- `user` may read the count queries in `idea`/`vote` repositories for the public profile; `idea`, `comment` and `vote` may use `user.entity` and `user.dto`.
- JPA scans the whole base package, so entities and Spring Data repositories are still found. `IdeaQueryRepository` and `IdeaQueryRepositoryImpl` must stay in the same package for the custom fragment to work.
- JPQL constructor expressions contain fully qualified names as strings; they are updated whenever a row record or DTO moves.

- **Cookie and login errors (deployment)**: `POST /auth/login` and
  `POST /auth/register` return HTTP 429 with a `Retry-After` header and the
  problem-detail detail `"Too many attempts. Please try again later."` when a
  rate limit is exceeded (see section 11). The login page shows the form-level
  message `"Too many attempts. Please wait a few minutes and try again."` and
  the join page shows the same text as a toast; only 429 is special-cased, other
  errors keep their existing messages.
- **Proxy headers and scheme (deployment)**: production requests travel
  Caddy (TLS) -> `frontend` nginx -> `backend`. nginx keeps
  `X-Forwarded-For $proxy_add_x_forwarded_for` and now passes
  `X-Forwarded-Proto $forwarded_proto`, where a `map` uses the incoming
  `X-Forwarded-Proto` if present and otherwise `$scheme`, so the dev stack
  (no incoming header) still sends `http`. The backend's `trust-proxy`
  (`TRUST_PROXY`) reads the first `X-Forwarded-For` entry only in production;
  Caddy is the only service publishing ports in `compose.prod.yaml`.

## 11. Production Deployment & Hardening

- **Profile**: production runs with `SPRING_PROFILES_ACTIVE=prod` and
  `application-prod.yml`, which disables springdoc (`/api/v3/api-docs`,
  `/api/swagger-ui.html` return 404), exposes only `GET /api/actuator/health`
  with details/components hidden, sets all `server.error.include-*` to
  false/never, enables graceful shutdown, and logs at INFO. The default and dev
  profiles keep API docs and current behaviour.
- **Startup safety (`ProductionStartupValidator`, prod profile only)**: refuses
  to start when `JWT_SECRET` is blank, shorter than 32 characters or contains an
  `.env.example` placeholder (`change-me`, `generate-a-random`,
  `PASTE_A_RANDOM...`); refuses when no `ADMIN` exists yet and `ADMIN_PASSWORD`
  is a placeholder or shorter than 12 characters; logs a warning when
  `COOKIE_SECURE=false`. The existing `AdminSeeder` still requires the admin
  variables only on first start, and its log no longer prints the username.
- **Rate limiting (`ratelimit/`)**: implemented in memory with no new library.
  - Login failures: 5 failed attempts per (client IP, lowercased/trimmed
    username/email) per 15 minutes; the 6th failure returns 429. A successful
    login clears that pair's failure counter (even after lockout), so a correct
    password is never blocked by prior failures from the same pair. Limits are
    applied after authentication failed; failed attempts 1–5 still return 401.
  - Login volume: 30 login requests per client IP per 15 minutes, checked before
    authentication.
  - Registration: 5 requests per client IP per hour, checked before creating
    the account (duplicate/validation attempts also count).
  - 429 responses are RFC 7807 problem-detail (`application/problem+json`,
    title `"Too Many Requests"`, detail
    `"Too many attempts. Please try again later."`) with `Retry-After` in
    whole seconds (ceiling of the remaining window).
  - Why: mitigate credential stuffing/brute force and mass registration without
    adding a dependency. Limits are per backend process, so the backend is
    intended to run as a single replica; counters reset on restart. The map is
    bounded to 10,000 active entries (oldest active entries evicted if full),
    thread-safe, and expired entries are removed by a scheduled sweep (default
    every 60 seconds via `app.rate-limit.eviction-interval-ms`) as well as on
    access. A `Clock` bean is injected for tests.
- **Client IP resolution (`ClientIpResolver`)**: client IP is the first
  `X-Forwarded-For` entry when `app.trust-proxy` (`TRUST_PROXY`, default false)
  is true, otherwise the remote address. Because Spring's
  `forward-headers-strategy: framework` wraps the request and filters the
  header, the resolver unwraps to the container request so `TRUST_PROXY` alone
  decides whether `X-Forwarded-For` is trusted. Enabling it is only safe behind
  a proxy that overwrites/appends the header and when the backend is not
  reachable directly.
- **Production stack (`compose.prod.yaml`, `Caddyfile`, `.env.example`,
  scripts)**: `compose.prod.yaml` is standalone (not an override): `db`
  (postgres:16, healthcheck, `db_data`), `backend` (prod profile,
  `TRUST_PROXY=true`, `COOKIE_SECURE` default true, `avatar_data`,
  `depends_on` db healthy, healthcheck `curl` on
  `http://localhost:8080/api/actuator/health`), `frontend`, and `caddy:2` with
  `DOMAIN`/`ACME_EMAIL`, `Caddyfile`, `caddy_data`/`caddy_config`, publishing
  `${HTTP_PORT:-80}`/`${HTTPS_PORT:-443}` plus `443/udp`. All services use
  json-file logging capped at 10 MB × 3 files. Caddyfile sets security headers
  (`Strict-Transport-Security "max-age=31536000"`, `X-Content-Type-Options
  nosniff`, `Referrer-Policy strict-origin-when-cross-origin`,
  `X-Frame-Options DENY`, removes `Server`), `encode zstd gzip` and proxies to
  `frontend:80`. Nothing except Caddy publishes ports: the backend, frontend
  and database are not reachable from the internet, so `TRUST_PROXY=true` is
  safe. `scripts/backup.sh` (pg_dump + avatar volume archive, keeps 14,
  resolves volume by Compose project label), `scripts/restore.sh` (confirmation
  `RESTORE`, drop/recreate schema, avatars, restart backend) and
  `scripts/deploy.sh` (`git pull --ff-only`, backup, rebuild/start, 120s health
  wait, status, prune dangling images, last 50 backend log lines on timeout)
  are LF-only (`*.sh text eol=lf`) executable scripts for Linux. `backups/` is
  git-ignored. Full server setup is in `docs/DEPLOYMENT.md`.

## 10. Refactoring Decisions

- **Search/query structure**: `IdeaQueryRepositoryImpl` keeps the custom fragment implementation and uses package-private `SearchPattern` for escaped `ILIKE ... ESCAPE '\'` patterns; JPQL mapping lives in `IdeaQueryMapper` with top-level `FeedRow`/`AdminRow`/`DetailRow`. Do not move custom fragment classes into different packages.
- **V4 migration**: `V4__performance_indexes.sql` supersedes the older feed/vote indexes and adds admin ordering indexes plus `pg_trgm` GIN indexes on idea title/description. It is already applied; future changes need new migrations, never edits to V4.
- **Query counts**: `QueryCountIntegrationTest` locks upper bounds per endpoint with Hibernate `Statistics` (`getPrepareStatementCount()`): 2 statements for public feed/detail, 3 for comment/my-ideas/admin/users, 5 for admin stats. Keep these bounds when changing queries; page-size checks verify constant counts.
- **Shared messages**: user-facing error/validation strings used by both security and services live in `common/ApiMessages`; new shared strings should go there instead of being copied.
- **Docker image**: `backend/Dockerfile` extracts Spring Boot layers (`dependencies`, `loader`, `snapshot-dependencies`, `application`) and runs as non-root user `app` (uid/gid 999) with `/data/avatars` owned by `app`. Fresh named volumes inherit that ownership; a pre-existing root-owned avatar volume needs a one-time `chown -R app:app /data/avatars` (done for `ideahub_avatar_data` in this environment). `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=75.0` makes heap sizing container-aware.
