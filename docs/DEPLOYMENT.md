# Deployment Guide

## Environment Preparation

1. Set production environment variables on both services:
   - **Backend:** `NODE_ENV=production`, `PORT=5000`, `API_PREFIX=/api/v1`, `CORS_ORIGIN=<frontend-origin>`, `COOKIE_SECRET=<strong-random-secret>`
   - **Frontend:** `NEXT_PUBLIC_APP_NAME="Electrical Ecommerce"`, `NEXT_PUBLIC_APP_URL=<frontend-origin>`, `NEXT_PUBLIC_API_BASE_URL=<backend-origin>/api/v1`

## Build & Start

### Backend

```bash
cd backend
npm ci
npm run build
npm run start
```

### Frontend

```bash
cd frontend
npm ci
npm run build
npm run start
```

## Health Verification

After deployment, verify the backend health endpoint returns HTTP `200`:

```bash
curl -f https://<backend-domain>/api/v1/health
```
