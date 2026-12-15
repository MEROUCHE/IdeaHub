# IdeaHub Backend

REST API for a community idea platform where members submit ideas, an admin moderates them, and members vote and comment.
Built with Spring Boot and PostgreSQL, secured with a JWT stored in an httpOnly cookie.

## Tech stack

- Java 21, Spring Boot 3.5.16, Maven wrapper
- PostgreSQL 16, Flyway migrations, Spring Data JPA
- Spring Security (JWT cookie), Bean Validation
- springdoc OpenAPI 2.8.17 (Swagger UI)
- JUnit 5, AssertJ, Testcontainers (PostgreSQL 16)

No Lombok. DTOs are Java records.

## Run locally (Windows PowerShell, dev profile)

1. Start the database from the repository root (`.env` there provides `DB_NAME`, `DB_USER`, `DB_PASSWORD`):

   ```powershell
   docker compose up -d db
   ```

   The compose file maps PostgreSQL to `127.0.0.1:5433` on this machine. If your setup uses
   `5432`, adjust `SPRING_DATASOURCE_URL` below.

2. Set the environment variables, then start the application from this folder:

   ```powershell
   $env:SPRING_PROFILES_ACTIVE     = "dev"
   $env:SPRING_DATASOURCE_URL      = "jdbc:postgresql://localhost:5433/ideahub"
   $env:SPRING_DATASOURCE_USERNAME = "ideahub"
   $env:SPRING_DATASOURCE_PASSWORD = "change-me"
   $env:JWT_SECRET                 = "a-random-secret-of-at-least-32-characters"
   $env:ADMIN_USERNAME             = "admin"
   $env:ADMIN_EMAIL                = "admin@ideahub.local"
   $env:ADMIN_PASSWORD             = "change-me-admin-password"

   ./mvnw spring-boot:run
   ```

   The API is served at `http://localhost:8080/api`. The `dev` profile supplies fallback
   values for `JWT_SECRET` and the `ADMIN_*` variables, so only the datasource settings are
   strictly needed for a local run.

## Environment variables

| Name | Required | Default | Meaning |
| --- | --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | Optional | none | Set to `dev` to use the dev defaults below. |
| `SPRING_DATASOURCE_URL` | Optional | `jdbc:postgresql://localhost:5432/ideahub` | JDBC URL of the database. Use `5433` when compose maps that port. |
| `SPRING_DATASOURCE_USERNAME` | Optional | `ideahub` | Database user. |
| `SPRING_DATASOURCE_PASSWORD` | Optional | `ideahub` | Database password. |
| `JWT_SECRET` | Required outside `dev` | dev: `dev-only-ideahub-jwt-secret-key-minimum-32-chars` | HMAC signing secret, at least 32 characters. |
| `JWT_EXPIRATION_MINUTES` | Optional | `1440` | Auth cookie and token lifetime in minutes. |
| `COOKIE_SECURE` | Optional | `false` | Set `true` to mark the auth cookie `Secure` (HTTPS only). |
| `AVATAR_DIR` | Optional | `./data/avatars` | Directory for uploaded profile photos (Docker sets `/data/avatars`). |
| `ADMIN_USERNAME` | Required when no admin exists | dev: `admin` | Username of the initial admin. |
| `ADMIN_EMAIL` | Required when no admin exists | dev: `admin@ideahub.local` | Email of the initial admin. |
| `ADMIN_PASSWORD` | Required when no admin exists | dev: `dev-admin-password-123` | Password of the initial admin. |

The `ADMIN_*` variables are only read when the database has no `ADMIN` user; if one exists,
missing values are ignored.

## Profile photos

Members upload a photo with `POST /profile/avatar` (multipart part `file`). Only JPEG and PNG
are accepted, at most 2 MB and between 64x64 and 4096x4096 pixels. The server stores a 256x256
JPEG (EXIF orientation applied, centre-cropped, transparency flattened on white, quality 0.85).
Photos are served publicly by `GET /users/{id}/avatar`; the computed `avatarUrl` fields point
at that endpoint. `PUT /profile` no longer accepts an external `avatarUrl`.

Files live under `AVATAR_DIR` (default `./data/avatars`, created at startup). In Docker they
live in the `avatar_data` volume mounted at `/data/avatars`. Backups must include
`avatar_data` together with the database volume; check the real volume name with
`docker volume ls` (for example `ideahub_avatar_data`).

## Run the tests

```powershell
./mvnw verify
```

Docker must be running: integration tests start a PostgreSQL 16 Testcontainer and run Flyway.

## API documentation

- Swagger UI: `http://localhost:8080/api/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/api/v3/api-docs`

Authentication uses the `ideahub_token` cookie. In Swagger UI, log in with `POST /auth/login`
first (or paste the cookie value into the `ideahub_token` security scheme).

## Project structure

Base package: `com.cscc.ideahub`, organized by feature; each feature keeps its layers in subpackages:

- `user/` — accounts, login, profile, avatars and public profiles. `controller`: `AuthController`, `ProfileController`, `UserController`; `service`: `UserService`, `AvatarService`, `AvatarStorage`, `AvatarImageProcessor`; `repository`: `UserRepository`; `entity`: `User`, `Role`; `dto`: `UserDto`, `ProfileDto`, `PublicProfileDto`, `AuthorDto`, auth and profile requests.
- `idea/` — ideas, feed and admin review. `controller`: `IdeaController`, `MyIdeasController`, `AdminIdeaController`, `AdminIdeaStatusFilter`; `service`: `IdeaService`; `repository`: `IdeaRepository`, `IdeaQueryRepository` and `IdeaQueryRepositoryImpl` (same package); `entity`: `Idea`, `IdeaStatus`, `Category`; `dto`: idea summaries, details, requests and `IdeaSort`.
- `vote/` — `Vote`, `VoteRepository`, `VoteService`, `VoteController`, `VoteResponse`.
- `comment/` — `Comment`, `CommentRepository`, `CommentService`, `CommentController`, `AdminCommentController`, comment DTOs.
- `stats/` — `AdminStatsController`, `AdminStatsService`, `AdminStatsDto` (no entity or repository).
- `security` — JWT service and filter, current-user helper, user principal.
- `config` — Spring Security, app properties, OpenAPI, initial admin seeding.
- `common` — shared page response, pagination, errors, text validation, `AvatarUrlResolver`; only code used by several features.

## Example requests

Use a cookie jar with `curl.exe` so the auth cookie is sent on later calls.

Register:

```powershell
curl.exe -i -c cookies.txt -H "Content-Type: application/json" `
  -d "{\"username\":\"alice\",\"email\":\"alice@example.com\",\"password\":\"Password123!\"}" `
  http://localhost:8080/api/auth/register
```

Log in (the `ideahub_token` cookie is written to `cookies.txt`):

```powershell
curl.exe -i -c cookies.txt -H "Content-Type: application/json" `
  -d "{\"identifier\":\"alice\",\"password\":\"Password123!\"}" `
  http://localhost:8080/api/auth/login
```

Create an idea:

```powershell
curl.exe -i -b cookies.txt -H "Content-Type: application/json" `
  -d "{\"title\":\"Community hack night\",\"description\":\"A monthly evening for building and sharing projects.\",\"category\":\"EVENT\"}" `
  http://localhost:8080/api/ideas
```

Log in as the admin (separate cookie jar) and approve idea `1`:

```powershell
curl.exe -i -c admin-cookies.txt -H "Content-Type: application/json" `
  -d "{\"identifier\":\"admin\",\"password\":\"change-me-admin-password\"}" `
  http://localhost:8080/api/auth/login

curl.exe -i -b admin-cookies.txt -X POST `
  http://localhost:8080/api/admin/ideas/1/approve
```

List the feed (public, no cookie needed):

```powershell
curl.exe "http://localhost:8080/api/ideas?sort=popular&page=0&size=10"
```

Vote for idea `1`:

```powershell
curl.exe -i -b cookies.txt -X PUT http://localhost:8080/api/ideas/1/vote
```

Comment on idea `1`:

```powershell
curl.exe -i -b cookies.txt -H "Content-Type: application/json" `
  -d "{\"content\":\"Great idea, count me in!\"}" `
  http://localhost:8080/api/ideas/1/comments
```
