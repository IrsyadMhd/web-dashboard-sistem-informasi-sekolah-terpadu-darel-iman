#!/usr/bin/env bash
set -euo pipefail

# Konfigurasi dinamis via environment variable (tanpa hardcode kredensial)
APP_DIR="${APP_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
BRANCH="${BRANCH:-staging}"
API_HEALTH_URL="${API_HEALTH_URL:-http://127.0.0.1:8000/api/health}"
PM2_APP_NAME="${PM2_APP_NAME:-simsit-websocket}"

echo "==> [1/7] Sinkronisasi kode terbaru dari branch: ${BRANCH}"
cd "${APP_DIR}"
git fetch origin "${BRANCH}"
git checkout "${BRANCH}"
git pull --ff-only origin "${BRANCH}"

echo "==> [2/7] Install dependensi PHP backend"
cd "${APP_DIR}/backend"
composer install --no-dev --optimize-autoloader --no-interaction

echo "==> [3/7] Migrasi database & optimasi cache Laravel"
php artisan migrate --force
php artisan optimize:clear
php artisan config:cache
php artisan route:cache
php artisan view:cache

echo "==> [4/7] Restart Laravel Queue Worker (graceful)"
php artisan queue:restart || true

echo "==> [5/7] Build frontend React (web-dashboard)"
cd "${APP_DIR}/web-dashboard"
npm ci --no-audit --no-fund
npm run build

echo "==> [6/7] Reload WebSocket server (PM2)"
cd "${APP_DIR}"
if command -v pm2 >/dev/null 2>&1; then
  if pm2 describe "${PM2_APP_NAME}" >/dev/null 2>&1; then
    pm2 reload "${PM2_APP_NAME}"
  else
    pm2 start web-dashboard/deploy/pm2/ecosystem.config.cjs --env staging
  fi
  pm2 save || true
else
  echo "    [INFO] PM2 tidak terpasang; lewati reload WebSocket."
fi

echo "==> [7/7] Verifikasi Health Check API (${API_HEALTH_URL})"
if command -v curl >/dev/null 2>&1; then
  HTTP_CODE="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "${API_HEALTH_URL}" || echo '000')"
  echo "    Health Check HTTP Status: ${HTTP_CODE}"
fi

echo "==> Deploy branch '${BRANCH}' selesai!"

