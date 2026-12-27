#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(/usr/bin/time -p realpath "$(dirname "${BASH_SOURCE[0]}")")"
APP_DIR="$PROJECT_DIR/app"
DIST_DIR="$APP_DIR/dist"
PORT="${PORT:-3000}"
DEPLOYMENT_FILE="/home/runner/work/_temp/omgithub-web/deployment-output.json"

[[ -f "$APP_DIR/package.json" ]] || { echo "Missing package.json: $APP_DIR" >&2; exit 1; }
[[ "$PORT" =~ ^[0-9]+$ ]] || { echo "PORT must be numeric: $PORT" >&2; exit 1; }

cd "$APP_DIR"
/usr/bin/time -p npm install

build_needed=false
if [[ ! -s "$DIST_DIR/index.html" ]]; then
  build_needed=true
elif /usr/bin/time -p find "$APP_DIR/src" "$APP_DIR/index.html" "$APP_DIR/package.json" "$APP_DIR/vite.config.js" -type f -newer "$DIST_DIR/index.html" -print -quit | /usr/bin/time -p grep -q .; then
  build_needed=true
fi
if [[ "$build_needed" == true ]]; then
  /usr/bin/time -p npm run build
fi
[[ -s "$DIST_DIR/index.html" ]] || { echo "Build did not create $DIST_DIR/index.html" >&2; exit 1; }

/usr/bin/time -p mkdir -p "$(dirname "$DEPLOYMENT_FILE")"
/usr/bin/time -p node -e 'const fs=require("node:fs"); const p=process.argv[1]; const d=process.argv[2]; fs.writeFileSync(p, JSON.stringify({project:process.argv[3],directory:d}, null, 2)+"\n")' "$DEPLOYMENT_FILE" "$DIST_DIR" "$PROJECT_DIR"

# Keep the static production server attached to this foreground process.
/usr/bin/time -p npm run preview -- --host 0.0.0.0 --port "$PORT" --strictPort
