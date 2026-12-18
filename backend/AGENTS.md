# IdeaHub Backend: Agent Instructions

## Project
IdeaHub is a community idea platform (members propose ideas, an admin approves
them, then members vote and comment). This folder is the BACKEND ONLY:
Spring Boot REST API + PostgreSQL. Do not touch ../frontend or root files
(compose.yaml, .env) unless the task says so.

## Read first
- docs/backend-plan.md: full spec (schema, business rules BR01-BR15, API, phases)
- ASSUMPTIONS.md: decisions already made. They override the plan where they differ.

## Stack
Java 21, Spring Boot 3.x, Maven wrapper, PostgreSQL 16, Flyway, Spring Security
(JWT in httpOnly cookie), Testcontainers for tests. No Lombok. DTOs are records.
Base package: com.cscc.ideahub, organized by FEATURE with the layers as
subpackages inside each feature (see the package layout section below).

## Package layout (by feature)

Never go back to layer-first packages (`controller/`, `service/`, ... at the base
package). Each feature owns only the layer folders it needs:

```
user/     controller, service, repository, entity, dto   accounts, login, profile, avatars, public profiles
idea/     controller, service, repository, entity, dto   ideas, feed, lifecycle, admin review, IdeaSort, AdminIdeaStatusFilter
vote/     controller, service, repository, entity, dto   voting
comment/  controller, service, repository, entity, dto   comments, admin comment moderation
stats/    controller, service, dto                       admin dashboard counts (no entity/repository)
```

- `IdeaHubApplication` stays at the root; `config/`, `security/` and `common/`
  keep their current contents.
- `common/` is only for code shared by several features or by the framework.
- New classes go into the owning feature's layer subpackage; if no feature fits,
  put them in `common/` and record why in ASSUMPTIONS.md.
- Test classes stay in `com.cscc.ideahub`; only their imports change.
- When a class moves, update fully qualified names inside JPQL strings and any
  other string, not just imports. Keep `IdeaQueryRepository` and
  `IdeaQueryRepositoryImpl` in the same package.

## Profile photos and public profiles
- Uploads only: JPEG or PNG, at most 2 MB, between 64x64 and 4096x4096.
  Thumbnailator applies the EXIF orientation, centre-crops to a square, resizes
  to 256x256, flattens transparency on white and writes a JPEG at quality 0.85.
- Files live under app.avatar.dir / AVATAR_DIR (default ./data/avatars) and are
  named <userId>-<uuid>.jpg; never use client file names.
- External avatar URLs are removed. GET /users/** is public and never exposes email.

## Production hardening (deployment)
- Auth rate limits (`ratelimit/`): in-memory, thread-safe bounded map (max 10,000
  entries, expired entries evicted by a scheduled sweep). Login records 5 failed
  attempts per (client IP, lowercased identifier) per 15 minutes and also caps
  login requests at 30 per IP per 15 minutes; a successful login clears the
  failure counter for that pair. Register is capped at 5 requests per IP per hour.
  Over-limit requests return 429 with `Retry-After` and problem-detail detail
  `"Too many attempts. Please try again later."`. Limits exist to slow credential
  stuffing and registration spam without adding a library; state is per-process,
  so the backend must run as a single replica (restart clears counters).
- Client IP: first `X-Forwarded-For` entry when `app.trust-proxy` (`TRUST_PROXY`)
  is true, else the remote address. `TRUST_PROXY` defaults to false; production
  enables it only because the backend has no published port and is reachable
  solely through the nginx/Caddy proxy chain. Never enable it on a directly
  exposed backend.
- `prod` profile (`application-prod.yml`, `SPRING_PROFILES_ACTIVE=prod`): disables
  springdoc/Swagger UI, exposes actuator health only with no details/components,
  disables all error include options, enables graceful shutdown and logs at INFO.
  `ProductionStartupValidator` refuses to start when `JWT_SECRET` is shorter than
  32 characters or contains an `.env.example` placeholder, and when no admin
  exists yet and `ADMIN_PASSWORD` is a placeholder or shorter than 12 characters;
  it logs a warning when `COOKIE_SECURE=false`. Default/dev/test profiles are
  unchanged.
- `compose.prod.yaml` publishes only Caddy's 80/443 ports; `db`, `backend` and
  `frontend` use `expose` only. `frontend/nginx.conf` preserves an incoming
  `X-Forwarded-Proto` (Caddy's) via a `map` falling back to `$scheme`, and appends
  to `X-Forwarded-For`; backend runs `server.forward-headers-strategy: framework`
  so the redirect/cookie scheme follows the proxy chain. Keep these headers
  intact when changing nginx or Caddy.

## Commands (run from this folder, Windows PowerShell)
- Compile: ./mvnw -q compile
- Tests:   ./mvnw verify (full checks: ./mvnw clean verify before finishing a task)
- Warning check: compile main sources with `javac -Xlint:all` and keep 0 warnings.

## Rules
- Controller -> Service -> Repository. No business logic in controllers.
- Package by feature, not by layer; inside a feature use controller/service/repository/entity/dto.
- Never return entities from controllers; use DTOs.
- Keep the statement-count regression tests in `QueryCountIntegrationTest` green: every tested
  endpoint must stay at a small constant number of SQL statements independent of page size.
- Keep services/shared message constants in `common/ApiMessages`; do not duplicate user-facing
  error strings. Read-only service methods stay `@Transactional(readOnly = true)`.
- Index changes only through new Flyway migrations (never edit V1-V4); measure with EXPLAIN (ANALYZE)
  before adding another index.
- Keep `backend/Dockerfile` layered (extracted Spring Boot layers), run as the non-root `app` user
  with `/data/avatars` writable, and keep container-aware JVM options through `JAVA_TOOL_OPTIONS`.
- Aim for methods under ~40 lines and classes under ~300 lines; fix all `javac -Xlint:all` warnings.
- All business rules are enforced in services and the database, never only in the UI.
- Schema changes only through new Flyway migrations. Never edit an existing one.
- No secrets in code. No Javadoc or license headers. No OpenAPI annotations until Phase 5.
- Do only the task requested. Do not rewrite existing files unless the task says so.
- Compile after every change and stop when the task is done.
- If something is unclear, make the simplest choice and add it to ASSUMPTIONS.md.

## Progress
- Phase 1 foundation: done
- Phase 2 accounts: done
- Phase 3 ideas: done
- Phase 4 votes and comments: done
- Phase 5 delivery: 5a OpenAPI documentation and 5b README/ASSUMPTIONS cleanup done; 5c Docker smoke test done by the owner
- Profile photos (uploads) and public member profiles: done
- Package reorganization by feature (layers inside each feature): done
- Production deployment (rate limits, prod profile, startup checks, compose.prod/Caddy): done