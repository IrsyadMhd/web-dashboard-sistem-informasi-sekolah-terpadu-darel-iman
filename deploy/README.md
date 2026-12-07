# Panduan Deploy Rutin Frontend (`web-dashboard`)

Script `deploy/deploy-staging.sh` di folder ini **100% khusus frontend React/Vite** (tidak memanggil `php artisan` atau `composer`, karena backend berada di repository terpisah).

## 1. Pengaturan `.env` di Server Staging (Cukup 1 Kali)
Jika frontend (`demoedu`) dan backend (`demoapi`) memakai subdomain terpisah, buat file `.env` di root folder `web-dashboard` server staging:
```env
VITE_API_BASE_URL=https://demoapi.dareliman.sch.id/api
VITE_BACKEND_URL=https://demoapi.dareliman.sch.id
```

## 2. Menjalankan Update Rutin di Server Staging
```bash
cd /path/ke/web-dashboard
chmod +x deploy/deploy-staging.sh
./deploy/deploy-staging.sh
```

Atau dengan cek HTTP domain staging setelah build:
```bash
SITE_HEALTH_URL="https://demoedu.dareliman.sch.id/masuk" ./deploy/deploy-staging.sh
```

Untuk deploy **Production** (`main`):
```bash
BRANCH=main ./deploy/deploy-staging.sh
```
