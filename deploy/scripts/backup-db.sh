#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
DB_NAME="${POSTGRES_DB:-electrical_ecommerce}"
DB_USER="${POSTGRES_USER:-ecom_user}"
OUT_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "[backup] Creating compressed PostgreSQL dump at ${OUT_FILE}..."
docker exec ecom_postgres pg_dump -U "$DB_USER" -d "$DB_NAME" --no-owner --no-privileges | gzip > "$OUT_FILE"

echo "[backup] Verifying backup archive..."
gzip -t "$OUT_FILE"

echo "[backup] Done: ${OUT_FILE}"
