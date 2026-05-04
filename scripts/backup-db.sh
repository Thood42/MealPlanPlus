#!/bin/bash
# Trigger an immediate backup
docker exec mealplanplus_db_backup /backup.sh
echo "Backup triggered. Check the ./backups directory."
