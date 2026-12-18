#!/usr/bin/env bash
# Deploy the latest production code and rebuild the stack.
#
# Usage (on the Linux server, from the repository checkout):
#   scripts/deploy.sh
#
# Fast-forwards git, takes a backup, rebuilds and starts compose.prod.yaml,
# waits up to 120 seconds for the backend healthcheck, shows container status
# and removes dangling images.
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
Usage: scripts/deploy.sh

Pulls the current branch with --ff-only, runs scripts/backup.sh, rebuilds and
starts the production stack, waits up to 120 seconds for the backend to become
healthy, prints container status, and prunes dangling Docker images.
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

echo "Pulling latest changes..."
git pull --ff-only

echo "Backing up database and avatars..."
"${SCRIPT_DIR}/backup.sh"

echo "Building and starting production stack..."
"${compose[@]}" up -d --build

echo "Waiting up to 120s for the backend to become healthy..."
deadline=$((SECONDS + 120))
healthy=0
while (( SECONDS < deadline )); do
  backend_id="$("${compose[@]}" ps -q backend || true)"
  if [[ -n "${backend_id}" ]]; then
    health="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "${backend_id}" 2>/dev/null || true)"
    if [[ "${health}" == "healthy" ]]; then
      healthy=1
      break
    fi
  fi
  sleep 3
done

if [[ "${healthy}" -ne 1 ]]; then
  echo "Error: backend did not become healthy within 120 seconds." >&2
  echo "Last 50 backend log lines:" >&2
  "${compose[@]}" logs --tail 50 backend >&2 || true
  exit 1
fi

echo "Backend is healthy. Container status:"
"${compose[@]}" ps

echo "Removing dangling images..."
docker image prune -f

echo "Deployment complete."
