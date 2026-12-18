#!/usr/bin/env bash
# Restore an IdeaHub database dump and avatar archive into the production stack.
#
# Usage:
#   scripts/restore.sh <db-backup.sql.gz> <avatars-backup.tar.gz>
#
# The script asks you to type RESTORE, stops the backend, drops and recreates
# the public schema, loads the database dump, replaces the avatar volume
# contents, and starts the backend again.
#
# Optional environment variables:
#   COMPOSE_ENV_FILE  extra --env-file passed to docker compose (for tests)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${REPO_ROOT}"

compose=(docker compose -f compose.prod.yaml)
if [[ -n "${COMPOSE_ENV_FILE:-}" ]]; then
  compose+=(--env-file "${COMPOSE_ENV_FILE}")
fi

usage() {
  cat <<'EOF'
Usage: scripts/restore.sh <db-backup.sql.gz> <avatars-backup.tar.gz>

Example:
  scripts/restore.sh backups/db-20260101-030000.sql.gz backups/avatars-20260101-030000.tar.gz

This replaces the current database schema and all avatars. You must type
RESTORE to confirm.
EOF
}

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  usage
  exit 0
fi
if [[ $# -ne 2 ]]; then
  usage >&2
  exit 2
fi

DB_BACKUP="$1"
AVATAR_BACKUP="$2"

if [[ ! -f "${DB_BACKUP}" || ! -r "${DB_BACKUP}" ]]; then
  echo "Error: database backup file not found or not readable: ${DB_BACKUP}" >&2
  exit 1
fi
if [[ ! -f "${AVATAR_BACKUP}" || ! -r "${AVATAR_BACKUP}" ]]; then
  echo "Error: avatar backup file not found or not readable: ${AVATAR_BACKUP}" >&2
  exit 1
fi

find_avatar_volume() {
  local db_container project volumes count
  db_container="$("${compose[@]}" ps -q db)"
  if [[ -z "${db_container}" ]]; then
    echo "Error: the db container for compose.prod.yaml is not running. Start the stack first." >&2
    return 1
  fi

  project="$(docker inspect --format '{{ index .Config.Labels "com.docker.compose.project" }}' "${db_container}")"
  if [[ -z "${project}" ]]; then
    echo "Error: could not determine the compose project label for the db container." >&2
    return 1
  fi

  volumes="$(docker volume ls --quiet \
    --filter "label=com.docker.compose.project=${project}" \
    --filter "label=com.docker.compose.volume=avatar_data")"
  count="$(printf '%s\n' "${volumes}" | sed '/^$/d' | wc -l | tr -d ' ')"
  if [[ "${count}" -ne 1 ]]; then
    echo "Error: expected exactly one avatar_data volume for compose project '${project}', found ${count}." >&2
    return 1
  fi
  printf '%s\n' "${volumes}"
}

avatar_volume="$(find_avatar_volume)"

echo "This will REPLACE the current IdeaHub database and avatar files with:"
echo "  Database: ${DB_BACKUP}"
echo "  Avatars:  ${AVATAR_BACKUP}"
read -r -p "Type RESTORE to continue: " confirmation
if [[ "${confirmation}" != "RESTORE" ]]; then
  echo "Restore aborted." >&2
  exit 1
fi

echo "Stopping backend..."
"${compose[@]}" stop backend

echo "Recreating database schema..."
"${compose[@]}" exec -T db sh -c \
  'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
   -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;"'

echo "Restoring database..."
gunzip -c -- "${DB_BACKUP}" | "${compose[@]}" exec -T db sh -c \
  'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'

echo "Restoring avatars..."
docker run --rm --entrypoint sh -v "${avatar_volume}:/data" postgres:16 \
  -c 'find /data -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +'
docker run --rm --interactive --entrypoint tar -v "${avatar_volume}:/data" postgres:16 \
  -xzf - -C /data --same-owner < "${AVATAR_BACKUP}"

echo "Starting backend..."
"${compose[@]}" start backend

echo "Restore complete. Check the backend health endpoint and logs."
