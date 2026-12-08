# Production Deployment Guide (Hostinger VPS)

This guide covers deploying **Electrical Ecommerce** (`frontend`, `backend`, `postgres`, `redis`, `nginx`) to a Hostinger KVM/Ubuntu VPS using Docker Compose, Nginx, and Let's Encrypt SSL.

## 1. Domain Architecture

| Surface | URL | Upstream |
| --- | --- | --- |
| Storefront | `https://yourdomain.com` | `frontend:3000` |
| Admin Dashboard | `https://yourdomain.com/admin` | `frontend:3000` |
| Backend API | `https://api.yourdomain.com` | `backend:5000` |

Point `A` DNS records for `@`, `www`, and `api` to your Hostinger VPS public IPv4 address.

---

## 2. GitHub & Secret Management Rules

- Push application source code to GitHub; **never** commit `.env`, `.env.production`, `.env.local`, SSL keys, `backend/uploads/`, or `backups/`.
- Verify `.gitignore` excludes `.env*` (except `.env.example` / `.env.production.example`).
- **Never** run `docker compose down -v` or `npx prisma migrate reset` on production.

---

## 3. VPS Prerequisites (Ubuntu 22.04 / 24.04)

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl ufw certbot

# Install Docker Engine + Docker Compose plugin
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"

# Configure firewall
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Clone the repository on the VPS:

```bash
git clone https://github.com/<your-org>/<your-repo>.git /opt/electrical-ecommerce
cd /opt/electrical-ecommerce
```

---

## 4. Environment Configuration

1. Create root Docker Compose environment file from template:

```bash
cp .env.production.example .env
```

Set strong `POSTGRES_PASSWORD`, production domains (`https://yourdomain.com`, `https://api.yourdomain.com/api/v1`), and public keys (`NEXT_PUBLIC_RAZORPAY_KEY_ID`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_GSC_VERIFICATION`).

2. Create backend production environment file:

```bash
cp backend/.env.example backend/.env.production
```

Configure in `backend/.env.production`:
- `NODE_ENV=production`
- `CORS_ORIGIN=https://yourdomain.com,https://www.yourdomain.com`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET` (use `openssl rand -hex 32` for each)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_PICKUP_LOCATION`, `SHIPROCKET_PICKUP_PINCODE`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`

---

## 5. SSL Certificate Setup (Let's Encrypt)

Replace `yourdomain.com` in `deploy/nginx/nginx.conf` with your actual domain:

```bash
sed -i 's/yourdomain.com/example.com/g' deploy/nginx/nginx.conf
```

Issue initial certificates before starting Nginx (using standalone mode while port 80 is free):

```bash
sudo mkdir -p /var/www/certbot
sudo certbot certonly --standalone \
  -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com \
  --email ops@yourdomain.com --agree-tos --non-interactive
```

Set up automatic renewal:

```bash
echo "0 3 * * * root certbot renew --quiet && docker exec ecom_nginx nginx -s reload" | sudo tee /etc/cron.d/certbot-renew
```

---

## 6. Build, Migrate & Launch

```bash
docker compose up -d --build
```

The backend container entrypoint runs `npx prisma migrate deploy` before starting `dist/server.js`.

Optional initial production seed (roles, permissions, default settings, CMS policy pages):

```bash
docker exec -it ecom_backend npx prisma db seed
```

---

## 7. Persistent Volumes, Backups & Restoration

- PostgreSQL data is persisted in Docker volume `ecom_pgdata`.
- Redis AOF data is persisted in Docker volume `ecom_redisdata`.
- Uploaded media is persisted in Docker volume `ecom_uploads`.

### Manual Backup

```bash
chmod +x deploy/scripts/backup-db.sh deploy/scripts/restore-db.sh
./deploy/scripts/backup-db.sh
```

### Automated Daily Backup (Cron)

```bash
echo "0 2 * * * root cd /opt/electrical-ecommerce && ./deploy/scripts/backup-db.sh >> /var/log/ecom-backup.log 2>&1" | sudo tee /etc/cron.d/ecom-backup
```

### Restore From Backup

Take a fresh backup first, then run:

```bash
./deploy/scripts/restore-db.sh ./backups/electrical_ecommerce_YYYYMMDD_HHMMSS.sql.gz
```

---

## 8. Health Checks & Logging

- Check container health and status:
  ```bash
  docker compose ps
  ```
- Inspect logs:
  ```bash
  docker compose logs -f --tail=100 backend
  docker compose logs -f --tail=100 frontend
  docker compose logs -f --tail=100 nginx
  ```
- Every service uses `restart: unless-stopped` and Docker `json-file` log rotation.

---

## 9. Production Smoke Test Checklist

1. `curl -fsS https://api.yourdomain.com/api/v1/health` returns `200 OK` with `"status": "ok"`.
2. `https://yourdomain.com` loads storefront, categories, and products.
3. `https://yourdomain.com/sitemap.xml` and `https://yourdomain.com/robots.txt` return valid responses.
4. `https://yourdomain.com/pages/privacy` and `/pages/return-policy` render published CMS pages.
5. `https://yourdomain.com/admin/login` authenticates admin user and loads `/admin` dashboard metrics from PostgreSQL.
6. Test full checkout -> Razorpay test/live payment -> webhook verification -> order status -> Shiprocket serviceability check.
7. Verify transactional email delivery for registration and order confirmation.
