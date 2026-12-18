# IdeaHub

IdeaHub is a community idea platform for the CSCC Tech Department: members
propose ideas, an admin (the owner) reviews and publishes them, and members
vote and comment. The backend is a Spring Boot REST API
(`backend/`, context path `/api`) backed by PostgreSQL; the frontend is a
React + TypeScript single-page app (`frontend/`) served by nginx, which also
proxies `/api` to the backend.

## Run everything

1. Copy `.env.example` to `.env` and fill in real values (especially
   `JWT_SECRET`, `DB_PASSWORD`, `ADMIN_PASSWORD`).
2. From the repository root:

   ```powershell
   docker compose up --build
   ```

That one command builds and starts the database, the backend and the
frontend. Stop with `docker compose down` (add `-v` to also delete the
database and avatar volumes).

## Deployment (production)

For a single Linux VPS there is a separate production stack in
`compose.prod.yaml`: Caddy terminates HTTPS (automatic Let's Encrypt
certificates), and only Caddy publishes ports 80/443; the frontend, backend
and PostgreSQL stay on the private Docker network. Full step-by-step
instructions for a fresh Ubuntu server are in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

Short version, on the server from the repository root after setting up DNS
and filling in the production section of `.env`:

```bash
cp .env.example .env          # fill in real values; see docs/DEPLOYMENT.md
docker compose -f compose.prod.yaml up -d --build
./scripts/deploy.sh           # update later: git pull + backup + rebuild
./scripts/backup.sh           # write ./backups/db-*.sql.gz and avatars-*.tar.gz
```

The production profile (`SPRING_PROFILES_ACTIVE=prod`) disables Swagger/OpenAPI
docs, exposes only `/api/actuator/health`, hides error details and refuses to
start with placeholder or weak secrets. Back up and restore with
`scripts/backup.sh` and `scripts/restore.sh`; see
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for updates, rollback, cron backups,
monitoring and troubleshooting.

## URLs

| URL                                        | What                                       |
| ------------------------------------------ | ------------------------------------------ |
| http://localhost:8082                      | Frontend (nginx, serves the built SPA)     |
| http://localhost:8082/api/swagger-ui.html  | API docs through the frontend proxy        |
| http://localhost:8082/api                  | API base through the proxy (same origin)   |
| http://localhost:8080/api                  | Backend directly (published for development) |
| http://localhost:8080/api/swagger-ui.html  | API docs on the backend directly           |

## Environment variables

All variables live in the root `.env` file (see `.env.example` for the
template — never commit the real `.env`):

| Variable                  | Meaning                                                        |
| ------------------------- | -------------------------------------------------------------- |
| `DB_NAME`                 | PostgreSQL database name                                       |
| `DB_USER`                 | PostgreSQL user                                                |
| `DB_PASSWORD`             | PostgreSQL password                                            |
| `JWT_SECRET`              | HMAC secret for auth tokens (use a long random string)         |
| `JWT_EXPIRATION_MINUTES`  | Auth cookie/token lifetime in minutes (default 1440)           |
| `COOKIE_SECURE`           | `true` marks the auth cookie `Secure` (HTTPS only)             |
| `ADMIN_USERNAME`          | Username of the initial admin (seeded when no admin exists)    |
| `ADMIN_EMAIL`             | Email of the initial admin                                     |
| `ADMIN_PASSWORD`          | Password of the initial admin                                  |
| `FRONTEND_PORT`           | Host port for the frontend service (default 8082)              |
| `TRUST_PROXY`             | Trust the first `X-Forwarded-For` entry for client IP (default false; true in production) |
| `DOMAIN`                  | Production domain served by Caddy (hostname only)              |
| `ACME_EMAIL`              | Email for Let's Encrypt certificate notices                    |
| `HTTP_PORT` / `HTTPS_PORT` | Host ports published by Caddy in production (default 80 / 443) |

The production-only variables live in the clearly marked second part of
`.env.example`; `.env` is git-ignored, and `.env.example` holds placeholders
only. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the complete guide.

## Profile photos and backups

Members upload a profile photo with `POST /api/profile/avatar` (JPEG or PNG,
at most 2 MB; the API stores a 256x256 JPEG). In Docker the files are kept in
the `avatar_data` volume mounted at `/data/avatars`, selected by
`AVATAR_DIR=/data/avatars`. Confirm the real volume name with
`docker volume ls` (it is `<project>_avatar_data`, for example
`ideahub_avatar_data`).

Backups must include both the database volume (`db_data`) and the
`avatar_data` volume; restoring the database alone leaves photo URLs pointing
at missing files. `PUT /api/profile` no longer accepts an external
`avatarUrl`.

## Demo data and smoke tests

Two PowerShell scripts in `scripts/` exercise the API over HTTP. Pass the
frontend base URL so requests go through the nginx proxy:

Seed demo members, ideas, votes and comments (run once; it stops if the feed
already has ideas unless you add `-Force`):

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\seed-demo.ps1 -Base http://localhost:8082/api -AdminUser admin -AdminPass "your-admin-password"
```

Run the end-to-end API smoke test (creates fresh users/ideas each run, so it
can be repeated):

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\smoke-test.ps1 -Base http://localhost:8082/api -AdminUser admin -AdminPass "your-admin-password"
```

## Running the tests

Backend (from `backend/`; Docker must be running for Testcontainers):

```powershell
./mvnw verify
```

Frontend (from `frontend/`):

```powershell
npm test        # Vitest suite (jsdom + MSW)
npm run lint    # oxlint
npm run build   # type-check + production build
```

For frontend-only development without Docker, run the backend (see
`backend/README.md`) plus `npm run dev` in `frontend/` — Vite proxies `/api`
to `http://localhost:8080`.

## Troubleshooting

- **A port is blocked or already in use** (Windows Hyper-V reserves some port
  ranges): change `FRONTEND_PORT` in `.env` for the frontend, and/or change
  the published host ports for the backend (`8080`) and database (`5433`) in
  `compose.yaml`, then restart with `docker compose up -d`.
- **Database password mistakes**: after changing `DB_PASSWORD` in `.env`, the
  existing database volume still has the old credentials. Run
  `docker compose down -v` to delete the volume and recreate the database
  with the new password (this deletes all local data), then start again.
- **Frontend returns 502 on `/api`**: the backend is probably still starting
  or unhealthy — check `docker compose ps` and `docker compose logs backend`.
- **Cookie not working over plain HTTP**: keep `COOKIE_SECURE=false` for
  local HTTP development; set it to `true` only behind HTTPS.
