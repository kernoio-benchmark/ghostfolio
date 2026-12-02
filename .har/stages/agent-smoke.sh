#!/usr/bin/env bash
# "Agent usable" smoke for a Ghostfolio slot (HARNESS_READINESS_CMD, run by the
# `readiness` stage on `verify --full`):
#   1. sign in with the slot's smoke user (anonymous login with its security
#      token), creating that user on first use — the first user of a fresh slot
#      database becomes ADMIN;
#   2. read the signed-in user from the API (authenticated request);
#   3. load the Angular client and reach the API through its dev-server proxy.
# The security token is kept in .har/state/agent-smoke-<id>.token (gitignored)
# so repeated verifies reuse one user instead of hitting the signup throttle.
set -euo pipefail

AGENT_ID="${1:-${AGENT_ID:?Usage: agent-smoke.sh <agent-id>}}"
: "${API_PORT:?API_PORT not set — run inside a slot launched with har env launch <id>}"
: "${FE_PORT:?FE_PORT not set — run inside a slot launched with har env launch <id>}"

api="http://localhost:${API_PORT}/api"
state_dir="${HAR_HARNESS_DIR:-.har}/state"
token_file="${state_dir}/agent-smoke-${AGENT_ID}.token"
mkdir -p "$state_dir"

json_field() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const v=JSON.parse(s)[process.argv[1]];if(v)process.stdout.write(String(v))})' "$1"; }

auth_token=""
if [ -s "$token_file" ]; then
  auth_token="$(curl -sf -X POST -H 'Content-Type: application/json' \
    -d "{\"accessToken\":\"$(cat "$token_file")\"}" "$api/v1/auth/anonymous" | json_field authToken || true)"
fi
if [ -z "$auth_token" ]; then
  echo "agent-smoke: creating the slot's smoke user" >&2
  signup="$(curl -sf -X POST -H 'Content-Type: application/json' -d '{}' "$api/v1/user")"
  printf '%s' "$signup" | json_field accessToken > "$token_file"
  auth_token="$(printf '%s' "$signup" | json_field authToken)"
fi
[ -n "$auth_token" ] || { echo "agent-smoke: could not sign in" >&2; exit 1; }

curl -sf -H "Authorization: Bearer $auth_token" "$api/v1/user" > /dev/null \
  || { echo "agent-smoke: GET /api/v1/user failed with a valid session" >&2; exit 1; }
echo "agent-smoke: authenticated API ok" >&2

curl -skf "https://localhost:${FE_PORT}/en/" | grep -q '<gf-root' \
  || { echo "agent-smoke: client did not serve https://localhost:${FE_PORT}/en/" >&2; exit 1; }
curl -skf "https://localhost:${FE_PORT}/api/v1/health" > /dev/null \
  || { echo "agent-smoke: client proxy did not reach the slot API" >&2; exit 1; }
echo "agent-smoke: client and proxy ok" >&2
