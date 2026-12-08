#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 <path-to-backup.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"
DB_NAME="${POSTGRES_DB:-electrical_ecommerce}"
DB_USER="${POSTGRES_USER:-ecom_user}"

if [ ! -f "$BACKUP_FILE" ]; then
  echo "Error: Backup file not found: $BACKUP_FILE"
  exit 1
fi

echo "WARNING: This will restore ${BACKUP_FILE} into database '${DB_NAME}'."
read -r -p "Type RESTORE to continue: " CONFIRM
if [ "$CONFIRM" != "RESTORE" ]; then
  echo "Aborted."
  exit 1
fi

echo "[restore] Verifying archive integrity..."
gzip -t "$BACKUP_FILE"

echo "[restore] Restoring database..."
gunzip -c "$BACKUP_FILE" | docker exec -i ecom_postgres psql -U "$DB_USER" -d "$DB_NAME"

echo "[restore] Restore completed."
