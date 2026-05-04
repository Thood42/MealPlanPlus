# Trigger an immediate backup
docker exec mealplanplus_db_backup /backup.sh
Write-Host "Backup triggered. Check the ./backups directory." -ForegroundColor Green
