# IdeaHub Backend — Assumptions & Decisions Log

This file records every owner decision and implementation assumption beyond or clarifying the baseline specification in `IdeaHub Backend Implementation Plan and Agent Instructions.md`. They override the plan where they differ.

## 1. DTOs & JSON Serialization

- **`ProfileDto`**: Contains all `UserDto` fields (`id`, `username`, `email`, `fullName`, `role`, `avatarUrl`) plus `bio` and `createdAt`.
- **`AuthorDto`**: Contains `id`, `username`, `fullName`, `avatarUrl`. `fullName` is `null` when the user has not set one.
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
- **`PUT /profile`**: `username` is required; `fullName`, `bio`, and `avatarUrl` are optional. Sending `null` or a blank string clears `fullName`, `bio`, or `avatarUrl`. `avatarUrl`, when non-empty, must be a valid `https://` URL of at most 500 characters.
- **Text normalization**: Passwords are never trimmed. Other string inputs are trimmed before validation and persistence. Usernames preserve the caller's casing while uniqueness checks and login matching are case-insensitive (`lower(username)`). Emails are stored in lowercase.
- **Role on registration (BR02)**: `POST /auth/register` ignores any `role` field in the request and always creates a `MEMBER`.

## 6. Security, Configuration & Documentation

- **CSRF disabled**: Auth uses a `SameSite=Lax` `httpOnly` cookie and all state-changing endpoints require JSON payloads, so browser form-based CSRF does not apply. CSRF protection is therefore disabled in `SecurityConfig`.
- **Public endpoints**: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /ideas`, `GET /ideas/*`, `GET /ideas/*/comments`, the actuator health endpoint, and the OpenAPI/Swagger paths are public. Everything else requires authentication; `/admin/**` requires `ROLE_ADMIN`. Public GETs still read the cookie when present to compute `hasVoted`.
- **Auth cookie**: `ideahub_token`, `httpOnly`, `SameSite=Lax`, path `/`; `Secure` follows `COOKIE_SECURE`.
- **Compose & environment**: `compose.yaml` binds PostgreSQL and the backend on localhost only for development and passes `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `COOKIE_SECURE`, and `JWT_EXPIRATION_MINUTES`. The database host port may be `5433` instead of `5432` if the default port is taken. `.env` is git-ignored and holds local placeholder values only.
- **Dev profile (`application-dev.yml`)**: Provides dev-only defaults for `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` for convenient local IDE runs.
- **`AdminSeeder`**: Fails startup only when no `ADMIN` user exists in the database and any of `ADMIN_USERNAME`, `ADMIN_EMAIL`, or `ADMIN_PASSWORD` is missing/blank. If an `ADMIN` user already exists, missing `ADMIN_*` env vars are skipped silently.
- **OpenAPI (Phase 5)**: springdoc serves the spec at `/api/v3/api-docs` and Swagger UI at `/api/swagger-ui.html`. A global cookie apiKey security scheme named `ideahub_token` describes authentication; both documentation paths are public.

## 7. Package Layout

- **Layer packages**: The backend was regrouped from feature packages (`user`, `idea`, `vote`, `comment`, `stats`) into layer packages (`controller`, `service`, `repository`, `entity`, `dto`). Behaviour, REST paths, JSON payloads, database schema and test names are unchanged; only package declarations, imports and fully qualified names inside JPQL constructor expressions were updated. `IdeaHubApplication` stays in the root package, and `config`, `security` and `common` keep their names.
- **`AdminIdeaStatusFilter`**: Lives in `controller` next to its only consumer, `AdminIdeaController`.
- **`IdeaSort`**: Stays in `common` because the controller, the service and the feed query repository all use it.
- **Tests**: Test classes remain in `com.cscc.ideahub`; only their imports changed.
