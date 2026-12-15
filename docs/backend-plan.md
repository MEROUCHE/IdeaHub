# IdeaHub Backend: Implementation Plan and Agent Instructions

Prepared for an AI coding agent. The source of truth for behaviour is the IdeaHub system design (CSCC Tech Department). This document turns it into concrete backend decisions.

## 1. How to use this document

- You are building ONLY the backend: a Spring Boot REST API with PostgreSQL. A separate React frontend (Vite) will call it. Do not build any UI.
- Work phase by phase (section 12). Finish and verify a phase before starting the next.
- The backend is the single place where business rules (BR01 to BR15) are enforced. Never rely on the frontend.
- When this document is silent, choose the simplest option that satisfies the rules and list every such assumption in ASSUMPTIONS.md at the repo root.
- Do not add features outside section 2. Do not add libraries outside section 3 without a stated reason.
- After each phase: the project builds, all tests pass, and you summarize what was done and what comes next.

## 2. Scope

**In scope:** accounts, profile, ideas with an approval workflow, featured (pinned) ideas, votes (simple upvotes), flat comments, search, filter, sort, pagination, admin moderation.

**Out of scope:** email verification, password reset, notifications, OAuth, nested replies, downvotes, multiple admins, image upload (avatar is a URL), user deletion, restoring archived ideas.

## 3. Tech stack

| Area | Choice |
| --- | --- |
| Language / build | Java 21 (or the project's version), Maven with wrapper |
| Framework | Spring Boot 3.x (latest stable): Web, Data JPA, Validation, Security, Actuator |
| Database | PostgreSQL 16 |
| Migrations | Flyway (flyway-core and flyway-database-postgresql) |
| Auth | BCrypt passwords, JWT (jjwt 0.12.x) stored in an httpOnly cookie |
| API docs | springdoc-openapi |
| Tests | JUnit 5, MockMvc, spring-security-test, Testcontainers (PostgreSQL) |

Notes: Lombok is not required; use Java records for DTOs. Set `spring.jpa.hibernate.ddl-auto=validate` (Flyway owns the schema) and `spring.jpa.open-in-view=false`.

## 4. Project structure

Base package `com.cscc.ideahub`, organized by FEATURE, with the layers as subpackages inside each feature (never layer-first packages at the base package):

```
IdeaHubApplication         application entry point (root)
config                      SecurityConfig, OpenApiConfig, AdminSeeder, properties classes
security                    JwtService, JwtAuthFilter, CurrentUser, UserPrincipal
common                      exceptions, GlobalExceptionHandler, PageResponse, PaginationValidator, validation helpers, AvatarUrlResolver
user/       controller      AuthController, ProfileController, UserController
            service         UserService, AvatarService, AvatarStorage, AvatarImageProcessor
            repository      UserRepository
            entity          User, Role
            dto             UserDto, ProfileDto, PublicProfileDto, AuthorDto, LoginRequest, RegisterRequest, UpdateProfileRequest
idea/       controller      IdeaController, MyIdeasController, AdminIdeaController, AdminIdeaStatusFilter
            service         IdeaService
            repository      IdeaRepository, IdeaQueryRepository (+Impl, same package)
            entity          Idea, IdeaStatus, Category
            dto             IdeaSummary, IdeaDetail, MyIdeaSummary, AdminIdeaSummary, IdeaRequest, RejectIdeaRequest, IdeaSort
vote/       controller      VoteController
            service         VoteService
            repository      VoteRepository
            entity          Vote
            dto             VoteResponse
comment/    controller      CommentController, AdminCommentController
            service         CommentService
            repository      CommentRepository
            entity          Comment
            dto             CommentDto, CommentRequest, AdminCommentDto
stats/      controller      AdminStatsController
            service         AdminStatsService
            dto             AdminStatsDto (no entity or repository)
```

Each feature only keeps the layer subfolders it needs. Code that belongs to no single feature goes in `common/` and is recorded in `backend/ASSUMPTIONS.md`. Moving a class also means updating fully qualified names inside JPQL strings, not just imports.

Layering: Controller (HTTP and validation) calls Service (rules, transactions, ownership checks) calls Repository. Never return entities from controllers. Services throw domain exceptions (NotFoundException, ForbiddenException, ConflictException) that GlobalExceptionHandler maps to HTTP responses. Use Instant for timestamps, `@Enumerated(EnumType.STRING)` for enums, and constructor injection everywhere.

## 5. Database schema (Flyway V1\_\_init.sql)

```sql
CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  username VARCHAR(30) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  full_name VARCHAR(100),
  bio VARCHAR(500),
  avatar_url VARCHAR(500),
  role VARCHAR(10) NOT NULL DEFAULT 'MEMBER' CHECK (role IN ('MEMBER','ADMIN')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX ux_users_username ON users (lower(username));
CREATE UNIQUE INDEX ux_users_email ON users (lower(email));

CREATE TABLE ideas (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(20) NOT NULL CHECK (category IN ('PROJECT','EVENT','IMPROVEMENT','OTHER')),
  status VARCHAR(10) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','REJECTED','ARCHIVED')),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  rejection_reason VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ck_featured_only_approved CHECK (NOT is_featured OR status = 'APPROVED'),
  CONSTRAINT ck_rejected_has_reason CHECK (status <> 'REJECTED' OR (rejection_reason IS NOT NULL AND length(trim(rejection_reason)) > 0))
);
CREATE INDEX ix_ideas_feed ON ideas (status, is_featured, published_at DESC);
CREATE INDEX ix_ideas_user ON ideas (user_id);

CREATE TABLE votes (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  idea_id BIGINT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_votes_user_idea UNIQUE (user_id, idea_id)
);
CREATE INDEX ix_votes_idea ON votes (idea_id);

CREATE TABLE comments (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  idea_id BIGINT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  content VARCHAR(1000) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_comments_idea ON comments (idea_id, created_at);
```

Store emails in lowercase. Never edit V1 after it is committed; schema changes go in new migrations (V2, V3, ...). `V2__categories.sql` widens the category set to `PROJECT`, `EVENT`, `EDUCATION`, `COMMUNITY`, `OTHER` and maps existing `IMPROVEMENT` rows to `OTHER`.

## 6. Business rules and where they are enforced

| Rule | Enforcement |
| --- | --- |
| BR01 unique email and username | Unique indexes; the service returns 409 naming the field |
| BR02 registration creates a member | Register ignores any role in the request and always sets MEMBER |
| BR03 new ideas are pending | IdeaService sets PENDING on create |
| BR04 only approved ideas are public | Public queries filter on APPROVED; detail returns 404 otherwise (owner and admin may still read their allowed ideas) |
| BR05 only authenticated users submit, vote, comment | Security config plus 401 handler |
| BR06 one vote per user per idea | Unique constraint plus idempotent PUT vote (catch the constraint violation on a race) |
| BR07 withdraw a vote | DELETE vote endpoint |
| BR08 own content only; admin moderates | Ownership check in the service; admin may delete any comment |
| BR09 only admin approves or rejects | /admin/\*\* requires ROLE\_ADMIN |
| BR10 only approved ideas can be featured | Check constraint plus service check (409) |
| BR11 featured first | Feed ORDER BY is\_featured DESC before any other sort key |
| BR12 rejection needs a reason | Request validation (400) plus check constraint |
| BR13 rejected ideas can be edited and resubmitted | Owner edit of a REJECTED idea moves it to PENDING and clears the reason |
| BR14 editing a published idea returns it to pending | Owner edit of an APPROVED idea moves it to PENDING and sets is\_featured to false |
| BR15 archived ideas get no new votes or comments | Service returns 409 when creating a vote or comment on an ARCHIVED idea |

## 7. Idea lifecycle

| From | To | Who | Trigger | Side effects |
| --- | --- | --- | --- | --- |
| (new) | PENDING | Member | POST /ideas | none |
| PENDING | APPROVED | Admin | approve | set published\_at if it is null; clear rejection\_reason |
| PENDING | REJECTED | Admin | reject | store the required reason |
| REJECTED | PENDING | Owner | PUT /ideas/{id} | clear rejection\_reason |
| APPROVED | PENDING | Owner | PUT /ideas/{id} | is\_featured false; leaves the feed; votes and comments are kept |
| APPROVED | ARCHIVED | Admin (archive) or Owner (withdraw) | archive or DELETE | is\_featured false |
| PENDING or REJECTED | deleted | Owner | DELETE /ideas/{id} | row removed |
| ARCHIVED | anything | nobody | none | 409 |

Editing a PENDING idea keeps it PENDING and updates its fields. Every transition not listed returns 409 with a clear message. Admin cannot edit other people's ideas.

## 8. Security design

- **Stateless auth.** On login, issue a JWT (subject is the user id, expiry from JWT\_EXPIRATION\_MINUTES, default 1440) in a cookie named `ideahub_token`: HttpOnly, SameSite=Lax, Path=/, Secure controlled by COOKIE\_SECURE. Logout clears the cookie.
- **JwtAuthFilter** reads the cookie, validates it, loads the user by id on each request (so role changes apply immediately) and sets the SecurityContext.
- **Public GET endpoints** still read the cookie when present (to compute hasVoted) but never require it.
- **Passwords:** BCrypt, length 8 to 72. Login accepts username or email in one `identifier` field and returns a generic 401 on failure without saying which part was wrong.
- **Authorization:** public: register, login, GET /ideas, GET /ideas/{id}, GET /ideas/{id}/comments, health, OpenAPI docs. /admin/\*\* requires ADMIN. Everything else requires authentication. Ownership rules are enforced again in services.
- **401 and 403 responses** are JSON in the common error format, never HTML redirects.
- **Admin seeding:** AdminSeeder runs at startup. If no ADMIN user exists it creates one from ADMIN\_USERNAME, ADMIN\_EMAIL and ADMIN\_PASSWORD; if those are missing it fails startup with a clear message. Never log the password.
- **CSRF** is disabled because auth uses a SameSite=Lax cookie behind a same-origin proxy and all writes require a JSON body. Record this in ASSUMPTIONS.md.
- Trim and validate all input lengths. Never return password\_hash. No stack traces in responses. No secrets in code or logs.

## 9. REST API (base path /api)

Set `server.servlet.context-path=/api` so controllers are mapped without the prefix. The Nginx proxy forwards /api/ to the backend without stripping it.

### Auth and profile

| Method | Path | Access | Input | Success | Errors |
| --- | --- | --- | --- | --- | --- |
| POST | /auth/register | Public | username (3 to 30; letters, digits, \_ . -), email, password, fullName optional | 201 UserDto (no auto login) | 400, 409 |
| POST | /auth/login | Public | identifier, password | 200 UserDto and cookie | 401 |
| POST | /auth/logout | Any | none | 204 | none |
| GET | /auth/me | Member | none | 200 UserDto | 401 |
| GET | /profile | Member | none | 200 ProfileDto | 401 |
| PUT | /profile | Member | fullName, username, bio (max 500), avatarUrl (https, max 500, optional) | 200 ProfileDto | 400, 409 |

### Ideas and interactions

| Method | Path | Access | Input | Success | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | /ideas | Public | search, category, sort (recent or popular, default recent), page (default 0), size (default 10, max 50) | 200 page of IdeaSummary | 400 |
| GET | /ideas/{id} | Public | none | 200 IdeaDetail | 404 |
| GET | /ideas/{id}/comments | Public | page, size | 200 page of CommentDto, oldest first | 404 |
| POST | /ideas | Member | title (3 to 120), description (10 to 5000), category | 201 IdeaDetail with status PENDING | 400, 401 |
| GET | /me/ideas | Member | status optional, page, size | 200 page of MyIdeaSummary | 401 |
| PUT | /ideas/{id} | Owner | same body as create | 200 IdeaDetail | 403, 404, 409 |
| DELETE | /ideas/{id} | Owner | none | 204 | 403, 404 |
| PUT | /ideas/{id}/vote | Member | none | 200 with voteCount and hasVoted true (idempotent) | 404, 409 |
| DELETE | /ideas/{id}/vote | Member | none | 200 with voteCount and hasVoted false (idempotent) | 404 |
| POST | /ideas/{id}/comments | Member | content (1 to 1000) | 201 CommentDto | 400, 404, 409 |
| PUT | /comments/{id} | Owner | content | 200 CommentDto | 403, 404 |
| DELETE | /comments/{id} | Owner or Admin | none | 204 | 403, 404 |

### Admin

| Method | Path | Input | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | /admin/ideas | status (default PENDING), page, size; pending sorted oldest first | 200 page of AdminIdeaSummary | 403 |
| POST | /admin/ideas/{id}/approve | none | 200 IdeaDetail | 404, 409 |
| POST | /admin/ideas/{id}/reject | reason (required, max 500) | 200 IdeaDetail | 400, 404, 409 |
| POST | /admin/ideas/{id}/pin | none | 200 IdeaDetail (APPROVED only) | 404, 409 |
| POST | /admin/ideas/{id}/unpin | none | 200 IdeaDetail | 404, 409 |
| POST | /admin/ideas/{id}/archive | none | 200 IdeaDetail (APPROVED only) | 404, 409 |
| GET | /admin/comments | page, size; newest first, with idea title and author | 200 page | 403 |

### DTOs and conventions

- **UserDto:** id, username, email, fullName, role, avatarUrl.
- **IdeaSummary:** id, title, excerpt (first 200 characters), category, author (id, username, avatarUrl), publishedAt, voteCount, commentCount, isFeatured, hasVoted (always false for visitors).
- **IdeaDetail:** summary fields plus full description, status, createdAt, updatedAt, and rejectionReason (only for the owner and admin).
- **MyIdeaSummary:** id, title, category, status, rejectionReason, createdAt, publishedAt, voteCount, commentCount.
- **CommentDto:** id, content, author (id, username, avatarUrl), createdAt, updatedAt.
- **Page responses:** content, page, size, totalElements, totalPages.
- **Errors:** RFC 7807 ProblemDetail JSON (status, title, detail). Validation errors add an `errors` object mapping field names to messages. Use 400 validation, 401 unauthenticated, 403 forbidden, 404 not found (also used to hide non-public ideas), 409 conflict (duplicates, invalid transitions, archived).
- Authors may vote on their own ideas. Withdrawing a vote on an archived idea is allowed. Only creating votes and comments is blocked on archived ideas.

## 10. Feed query requirements

- Only `status = APPROVED`.
- Order: `is_featured DESC` first, then the sort key. Recent: `published_at DESC, id DESC`. Popular: voteCount DESC, then `published_at DESC, id DESC`.
- search: case-insensitive match on title or description (ILIKE with the term escaped for % and \_). Trim it and ignore blank values.
- category: exact match.
- voteCount and commentCount must come from the same query (correlated subqueries or grouped joins), and hasVoted from an EXISTS check for the current user. No N+1 queries.
- Pagination is mandatory.
- Implement with a JPQL projection or a Spring Data custom repository, whichever is simplest while avoiding N+1, and cover it with tests.

## 11. Configuration and Docker

```yaml
server:
  servlet:
    context-path: /api
  forward-headers-strategy: framework
spring:
  datasource:
    url: ${SPRING_DATASOURCE_URL:jdbc:postgresql://localhost:5432/ideahub}
    username: ${SPRING_DATASOURCE_USERNAME:ideahub}
    password: ${SPRING_DATASOURCE_PASSWORD:ideahub}
  jpa:
    open-in-view: false
    hibernate:
      ddl-auto: validate
  flyway:
    enabled: true
app:
  jwt:
    secret: ${JWT_SECRET}
    expiration-minutes: ${JWT_EXPIRATION_MINUTES:1440}
  cookie:
    secure: ${COOKIE_SECURE:false}
  admin:
    username: ${ADMIN_USERNAME:}
    email: ${ADMIN_EMAIL:}
    password: ${ADMIN_PASSWORD:}
management:
  endpoints:
    web:
      exposure:
        include: health
```

- JWT\_SECRET has no default and must be at least 32 characters; startup fails if it is missing or short. Add an `application-dev.yml` profile with a dev-only secret for local runs.
- Required environment variables: SPRING\_DATASOURCE\_URL, SPRING\_DATASOURCE\_USERNAME, SPRING\_DATASOURCE\_PASSWORD, JWT\_SECRET, ADMIN\_USERNAME, ADMIN\_EMAIL, ADMIN\_PASSWORD. Optional: JWT\_EXPIRATION\_MINUTES, COOKIE\_SECURE. The project's compose.yaml `backend` service must pass all of them (add the ADMIN\_\* and COOKIE\_SECURE variables to .env and .env.example).
- Local runs from the IDE must work with the defaults against the PostgreSQL container on localhost:5432.
- Deliver `backend/Dockerfile` (multi-stage), a `.dockerignore` (target/, .git/, .idea/), and `backend/README.md` with run instructions and example curl commands.

```dockerfile
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline
COPY src ./src
RUN mvn package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
```

## 12. Implementation phases

**Phase 1: Foundation.** Initialize the Maven project with the dependencies in section 3, write application.yml, Flyway V1, entities, repositories, exceptions, GlobalExceptionHandler, a Testcontainers base test class, and the Dockerfile. Done when the app starts on an empty database, the migration runs, `/api/actuator/health` returns UP, and a context-load test passes.

**Phase 2: Accounts.** Register, login, logout, me, profile, JwtService, JwtAuthFilter, SecurityConfig, AdminSeeder. Tests: register succeeds, duplicate username and email give 409, a role field in the request is ignored, login by username and by email, wrong password gives 401, admin is seeded, a member gets 403 on /admin/\*\*, a visitor gets 401 on member endpoints.

**Phase 3: Ideas.** Create, my ideas, edit and resubmit, withdraw, public feed and detail with search and category filter, admin approve, reject, pin, unpin, archive, and all lifecycle transitions from section 7. Tests cover acceptance scenarios 2 to 6 and 9 to 10 from section 13.

**Phase 4: Interactions.** Votes, comments, admin comments list, popular sorting, counts, hasVoted. Tests: duplicate vote leaves one vote (including a concurrent attempt), vote and comment on an archived idea give 409, comment edit and delete permissions, deleting a vote.

**Phase 5: Delivery.** Complete OpenAPI annotations, README, ASSUMPTIONS.md, run the full test suite, and smoke test with `docker compose up --build`: log in as the seeded admin, register a member, submit an idea, approve it, vote, comment, pin, archive.

## 13. Acceptance tests (automated integration tests)

| # | Scenario | Expected result |
| --- | --- | --- |
| 1 | Visitor signs up and logs in | Member endpoints become available |
| 2 | Member submits an idea | /me/ideas shows it as PENDING |
| 3 | Visitor searches for a pending idea | Not in results; GET detail returns 404 |
| 4 | Admin approves an idea | It appears in the public feed |
| 5 | Admin rejects an idea | Author reads the reason; rejecting without a reason gives 400 |
| 6 | Admin pins an approved idea | It is first in the feed even with fewer votes than another idea |
| 7 | Member votes twice on one idea | Exactly one vote exists |
| 8 | Member posts a comment | It appears on the published idea |
| 9 | Member calls an admin endpoint | 403 (visitor gets 401) |
| 10 | Admin archives an idea | It leaves the feed; new votes and comments give 409 |

Extra tests: editing an approved idea makes it PENDING, removes it from the feed and unpins it; editing a rejected idea makes it PENDING and clears the reason; pinning a pending idea gives 409; a member cannot edit another member's idea (403); a comment can be deleted by its owner and by an admin but not by another member; registering with role ADMIN in the body creates a MEMBER.

## 14. Definition of done and rules

- `./mvnw verify` passes with all tests green.
- `docker compose up --build` starts everything and the API answers at /api through the frontend proxy (or directly on port 8080 for testing).
- No secrets committed; `.env.example` is present.
- Every endpoint in section 9 exists, is documented in OpenAPI, has a security rule, and has at least one test.
- No business logic in controllers. Services are transactional on writes.
- ASSUMPTIONS.md lists every decision not covered by this document. Decisions already made here that you must keep: categories are PROJECT, EVENT, EDUCATION, COMMUNITY, OTHER; withdrawing a pending or rejected idea deletes it, withdrawing an approved idea archives it; archived is terminal; avatar is a URL; published\_at is set on first approval only.
