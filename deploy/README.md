# Panduan Auto-Service & Deploy Staging SIMSIT

Folder ini berisi template layanan otomatis untuk VPS Staging agar **Queue Worker**, **Artisan Scheduler**, dan **WebSocket Server** berjalan otomatis tanpa perlu dijalankan manual.

## 1. Queue Worker (Supervisor)
```bash
sudo cp web-dashboard/deploy/supervisor/simsit-queue.conf /etc/supervisor/conf.d/simsit-queue.conf
# Sesuaikan path /var/www/simsit di file tersebut jika berbeda
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl status simsit-queue-worker:*
```

## 2. WebSocket Server (PM2)
```bash
pm2 start web-dashboard/deploy/pm2/ecosystem.config.cjs --env staging
pm2 save
pm2 startup
```

## 3. Scheduler Otomatis (Crontab)
Tambahkan baris dari `web-dashboard/deploy/cron/simsit-scheduler.cron` ke crontab user web server (`www-data`):
```bash
crontab -u www-data -e
```

## 4. Mode Aman SIPDEI di Staging (`.env`)
Pada `backend/.env` server staging, atur variabel berikut agar staging tidak menyentuh transaksi produksi:
```env
APP_ENV=staging
APP_DEBUG=false
SIPDEI_PROVIDER=simulation
SIPDEI_PORTAL_SYNC_ENABLED=false
```

## 5. Menjalankan Deploy Staging
```bash
chmod +x web-dashboard/deploy/deploy-staging.sh
APP_DIR=/var/www/simsit BRANCH=staging API_HEALTH_URL=https://demoapi.dareliman.sch.id/api/health ./web-dashboard/deploy/deploy-staging.sh
```

