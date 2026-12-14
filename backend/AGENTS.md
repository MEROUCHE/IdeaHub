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
Base package: com.cscc.ideahub, organized by layer (controller, service,
repository, entity, dto) with shared config, security and common packages.

## Profile photos and public profiles
- Uploads only: JPEG or PNG, at most 2 MB, between 64x64 and 4096x4096.
  Thumbnailator applies the EXIF orientation, centre-crops to a square, resizes
  to 256x256, flattens transparency on white and writes a JPEG at quality 0.85.
- Files live under app.avatar.dir / AVATAR_DIR (default ./data/avatars) and are
  named <userId>-<uuid>.jpg; never use client file names.
- External avatar URLs are removed. GET /users/** is public and never exposes email.

## Commands (run from this folder, Windows PowerShell)
- Compile: ./mvnw -q compile
- Tests:   ./mvnw verify

## Rules
- Controller -> Service -> Repository. No business logic in controllers.
- Never return entities from controllers; use DTOs.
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