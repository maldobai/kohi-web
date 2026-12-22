#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export NG_CLI_ANALYTICS=false DOTNET_CLI_TELEMETRY_OPTOUT=1
dotnet run --project Server --configuration Release --no-launch-profile -- export "$PWD/client/generated/catalog.json"
(
  cd client
  npm ci --ignore-scripts --no-fund --no-audit
  npm test
  npm run build -- --base-href ./
  cp dist/kohi/3rdpartylicenses.txt dist/kohi/browser/
  cp node_modules/@fontsource-variable/inter/LICENSE dist/kohi/browser/Inter-LICENSE.txt
  cp node_modules/@fontsource/dm-serif-display/LICENSE dist/kohi/browser/DM-Serif-Display-LICENSE.txt
  cp ../LICENSE dist/kohi/browser/LICENSE.txt
)
if [[ "${1:-}" == "--server" ]]; then
  dotnet publish Server -c Release -o "$PWD/out"
  mkdir -p out/wwwroot
  cp -R client/dist/kohi/browser/. out/wwwroot/
  # ASP.NET serves the catalog directly in this distribution.
  rm -f out/wwwroot/api/catalog.json
fi
