#!/usr/bin/env bash
# Back up the IdeaHub production database and avatar volume.
#
# Usage (from anywhere; run on the Linux server in the repository):
#   scripts/backup.sh
#
# Creates ./backups/db-<UTC timestamp>.sql.gz and
# ./backups/avatars-<UTC timestamp>.tar.gz, keeps the newest 14 of each,
# and prints the resulting file sizes. Requires the production stack to be
# running (docker compose -f compose.prod.yaml).
#
# Optional environment variables:
#   COMPOSE_ENV_FILE  extra --env-file passed to docker compose (for tests)
#   BACKUP_DIR        destination directory (default: ./backups)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${REPO_ROOT}"

BACKUP_DIR="${BACKUP_DIR:-${REPO_ROOT}/backups}"
KEEP_COUNT=14

compose=(docker compose -f compose.prod.yaml)
if [[ -n "${COMPOSE_ENV_FILE:-}" ]]; then
  compose+=(--env-file "${COMPOSE_ENV_FILE}")
fi

usage() {
  cat <<'EOF'
Usage: scripts/backup.sh

Backs up the PostgreSQL database and uploaded avatars from the running
production stack (compose.prod.yaml) into ./backups and keeps the newest 14
files of each kind.
EOF
}

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  usage
  exit 0
fi
if [[ $# -ne 0 ]]; then
  usage >&2
  exit 2
fi

# Resolve the actual avatar volume name from the compose project label.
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

keep_newest_14() {
  local pattern="$1"
  local files=()
  mapfile -t files < <(find "${BACKUP_DIR}" -maxdepth 1 -type f -name "${pattern}" -printf '%f\n' | sort -r)
  if (( ${#files[@]} > KEEP_COUNT )); then
    local old file
    for old in "${files[@]:KEEP_COUNT}"; do
      rm -f -- "${BACKUP_DIR}/${old}"
    done
  fi
}

umask 077
mkdir -p "${BACKUP_DIR}"

timestamp="$(date -u +%Y%m%d-%H%M%S)"
db_file="${BACKUP_DIR}/db-${timestamp}.sql.gz"
avatar_file="${BACKUP_DIR}/avatars-${timestamp}.tar.gz"
db_tmp="${db_file}.tmp.$$"
avatar_tmp="${avatar_file}.tmp.$$"

cleanup() {
  rm -f -- "${db_tmp}" "${avatar_tmp}"
}
trap cleanup EXIT

# Dump through the running db container so no host PostgreSQL client is needed.
if ! "${compose[@]}" exec -T db sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB"' | gzip -c > "${db_tmp}"; then
  echo "Error: database backup failed." >&2
  exit 1
fi
mv -f -- "${db_tmp}" "${db_file}"

avatar_volume="$(find_avatar_volume)"
# Use an existing stack image (postgres:16) with tar; the volume is read-only.
if ! docker run --rm --entrypoint tar \
  -v "${avatar_volume}:/data:ro" \
  postgres:16 -czf - -C /data . > "${avatar_tmp}"; then
  echo "Error: avatar volume backup failed." >&2
  exit 1
fi
mv -f -- "${avatar_tmp}" "${avatar_file}"

keep_newest_14 'db-*.sql.gz'
keep_newest_14 'avatars-*.tar.gz'

echo "Backup complete:"
echo "  Database: ${db_file} ($(du -h -- "${db_file}" | cut -f1))"
echo "  Avatars:  ${avatar_file} ($(du -h -- "${avatar_file}" | cut -f1))"
