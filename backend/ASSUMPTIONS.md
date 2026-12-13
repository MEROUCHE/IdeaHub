# IdeaHub Backend — Assumptions & Decisions Log

This file records every owner decision and implementation assumption beyond or clarifying the baseline specification in `IdeaHub Backend Implementation Plan and Agent Instructions.md`.

## 1. DTOs & JSON Serialization

- **`ProfileDto`**: Contains all `UserDto` fields (`id`, `username`, `email`, `fullName`, `role`, `avatarUrl`) plus `bio` and `createdAt`.
- **`AdminIdeaSummary`**: Contains `id`, `title`, `category`, `status`, `isFeatured`, `rejectionReason`, `author` (`id`, `username`, `avatarUrl` — no `email`), `createdAt`, `publishedAt`, `updatedAt`, `voteCount`, and `commentCount`.
- **`AdminCommentDto`** (`GET /admin/comments`): Contains all `CommentDto` fields (`id`, `content`, `author`, `createdAt`, `updatedAt`) plus `ideaId` and `ideaTitle`.
- **Vote response DTO**: `PUT /ideas/{id}/vote` and `DELETE /ideas/{id}/vote` return `{ "ideaId": ..., "voteCount": ..., "hasVoted": ... }`.
- **Boolean JSON property names**: Serialized JSON property names are explicitly `isFeatured` and `hasVoted` (not `featured` or `voted`).

## 2. Idea & Comment Lifecycle Edge Cases

- **Withdrawing an idea (`DELETE /ideas/{id}`)**:
  - On a `PENDING` or `REJECTED` idea: permanently deletes the row and returns `204 No Content`.
  - On an `APPROVED` idea: transitions the idea to `ARCHIVED` (sets `isFeatured = false`) and returns `204 No Content`.
  - On an already `ARCHIVED` idea: returns `409 Conflict`.
- **Comment visibility (`GET /ideas/{id}/comments`)**: Mirrors `GET /ideas/{id}` visibility — publicly accessible only when the idea is `APPROVED`; accessible to the idea owner and `ADMIN` for non-approved statuses; returns `404 Not Found` to everyone else.
- **Comments on `ARCHIVED` ideas**: Creating new votes or new comments on an `ARCHIVED` idea returns `409 Conflict`. Editing (`PUT /comments/{id}`) or deleting (`DELETE /comments/{id}`) an existing comment on an `ARCHIVED` idea remains allowed for the comment author (and `ADMIN` may delete any comment).
- **Non-owner `PUT` / `DELETE` on `/ideas/{id}`**: Returns `404 Not Found` if the idea is not visible to that caller (i.e. not `APPROVED`), and `403 Forbidden` if it is a public `APPROVED` idea. An `ADMIN` who is not the idea owner also receives `403 Forbidden` on edit/delete.
- **Pin / unpin idempotency**: `POST /admin/ideas/{id}/pin` and `POST /admin/ideas/{id}/unpin` are idempotent (`200 OK` if already in the requested state) and return `409 Conflict` if the idea status is not `APPROVED`.

## 3. Validation, Sorting & Pagination

- **`PUT /profile`**: `username` is required; `fullName`, `bio`, and `avatarUrl` are optional. Sending `null` or a blank string clears `fullName`, `bio`, or `avatarUrl`. `avatarUrl`, when non-empty, must use `https://` in every environment.
- **Excerpt calculation (`IdeaSummary.excerpt`)**: First 200 characters of the trimmed description; if the trimmed description exceeds 200 characters, truncate to 200 characters and append ASCII `"..."`.
- **Pagination & query validation**: All paged endpoints share `page` (default `0`, min `0`) and `size` (default `10`, min `1`, max `50`). Invalid values (`page < 0`, `size < 1`, `size > 50`, unknown `sort`, unknown `category`, unknown `status`) return `400 Bad Request` without silent clamping.
- **`GET /me/ideas`**: Returns all statuses (including `ARCHIVED`) when `status` is omitted, sorted by `createdAt DESC, id DESC`.
- **`GET /admin/ideas`**: `PENDING` ideas are sorted by `createdAt ASC, id ASC` (oldest first); all other statuses are sorted by `updatedAt DESC, id DESC`.
- **Text normalization**: Passwords are never trimmed. Other string inputs are trimmed before validation and persistence. Usernames preserve the caller's casing while uniqueness checks and login matching are case-insensitive (`lower(username)`). Emails are stored in lowercase.

## 4. Security, Configuration & Repository

- **CSRF disabled**: Auth uses a `SameSite=Lax` `httpOnly` cookie behind a same-origin Nginx reverse proxy and all state-changing endpoints require JSON payloads (or explicit API endpoints without HTML form submissions).
- **Compose & environment**: `compose.yaml` binds PostgreSQL (`127.0.0.1:5432:5432`) and backend (`127.0.0.1:8080:8080`) on localhost only for development, and passes `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `COOKIE_SECURE`, and `JWT_EXPIRATION_MINUTES`. `.env` is git-ignored and holds local placeholder values only.
- **Dev profile (`application-dev.yml`)**: Provides dev-only defaults for `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` for convenient local IDE runs.
- **`AdminSeeder`**: Fails startup only when no `ADMIN` user exists in the database and any of `ADMIN_USERNAME`, `ADMIN_EMAIL`, or `ADMIN_PASSWORD` is missing/blank. If an `ADMIN` user already exists, missing `ADMIN_*` env vars are skipped silently.
