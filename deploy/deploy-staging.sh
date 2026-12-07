#!/usr/bin/env bash
set -euo pipefail

# Script update rutin khusus frontend web-dashboard (tanpa php artisan / composer)
WEB_DIR="${WEB_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
BRANCH="${BRANCH:-staging}"
SITE_HEALTH_URL="${SITE_HEALTH_URL:-}"

echo "==> [1/4] Sinkronisasi kode web-dashboard dari branch: ${BRANCH}"
cd "${WEB_DIR}"
git fetch origin "${BRANCH}"
git checkout "${BRANCH}"
git pull --ff-only origin "${BRANCH}"

echo "==> [2/4] Memeriksa konfigurasi .env frontend"
if [ -f ".env" ]; then
  echo "    File .env ditemukan di ${WEB_DIR}/.env"
  grep -E "^VITE_API_BASE_URL=" .env || echo "    [INFO] VITE_API_BASE_URL tidak diset (akan memakai domain origin otomatis)."
else
  echo "    [INFO] File .env tidak ditemukan (build akan memakai domain origin otomatis)."
fi

echo "==> [3/4] Install dependensi Node & build produksi (Vite)"
npm ci --no-audit --no-fund
npm run build

echo "==> [4/4] Verifikasi hasil build (dist/index.html)"
if [ ! -f "${WEB_DIR}/dist/index.html" ]; then
  echo "    [ERROR] dist/index.html tidak ditemukan setelah build!"
  exit 1
fi
echo "    Build frontend berhasil: ${WEB_DIR}/dist/"

if [ -n "${SITE_HEALTH_URL}" ] && command -v curl >/dev/null 2>&1; then
  HTTP_CODE="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "${SITE_HEALTH_URL}" || echo '000')"
  echo "    Health Check (${SITE_HEALTH_URL}): HTTP ${HTTP_CODE}"
fi

echo "==> Update frontend branch '${BRANCH}' selesai!"
