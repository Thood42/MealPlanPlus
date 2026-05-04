#!/bin/bash
# Restore the database from a backup file
if [ -z "$1" ]; then
  echo "Usage: ./scripts/restore-db.sh <relative-path-to-file>"
  echo "Example: ./scripts/restore-db.sh daily/mealplanplus-2024-05-04.sql.gz"
  echo ""
  echo "Available backups:"
  find backups/ -name "*.sql.gz" | sed 's|^backups/||' || echo "No backups found."
  exit 1
fi

FILE=$1
if [ ! -f "backups/$FILE" ]; then
  echo "Error: backups/$FILE not found."
  exit 1
fi

echo "Restoring database from backups/$FILE..."
# Use the backup container to decompress and the db container to restore
docker exec -i mealplanplus_db_backup sh -c "gunzip -c /backups/$FILE" | docker exec -i mealplanplus_db psql -U mealplan -d mealplanplus

echo "Restore complete."
