#!/usr/bin/env bash
# Run after build.sh --server. Serve the compiled site on loopback for this test only.
set -euo pipefail
cd "$(dirname "$0")/.."

server_url="http://127.0.0.1:${KOHI_PORT:-5201}"
(
  cd out
  exec dotnet Kohi.Web.dll --urls "$server_url"
) &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT

for attempt in {1..30}; do
  kill -0 "$server_pid" || exit 1
  if curl --fail --silent "$server_url/health" > /dev/null; then
    cd client
    KOHI_URL="$server_url/" npm run test:browser
    exit 0
  fi
  sleep 1
done

echo "The local server did not become ready at $server_url" >&2
exit 1
