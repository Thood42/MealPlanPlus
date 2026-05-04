param (
    [Parameter(Mandatory=$false)]
    [string]$File
)

if (-not $File) {
    Write-Host "Usage: .\scripts\restore-db.ps1 <relative-path-to-file>" -ForegroundColor Yellow
    Write-Host "Example: .\scripts\restore-db.ps1 daily\mealplanplus-2024-05-04.sql.gz" -ForegroundColor Yellow
    Write-Host "`nAvailable backups:"
    if (Test-Path backups) {
        $backupsDir = Get-Item backups
        Get-ChildItem -Path backups -Recurse -Filter *.sql.gz | ForEach-Object {
            $RelativePath = $_.FullName.Substring($backupsDir.FullName.Length + 1)
            Write-Host "  $RelativePath"
        }
    } else {
        Write-Host "No backups found."
    }
    exit
}

# Normalize path for Windows/Docker consistency
$NormalizedFile = $File.Replace("\", "/")
$Path = "backups/$NormalizedFile"

if (-not (Test-Path $Path)) {
    Write-Error "File not found: $Path"
    exit
}

Write-Host "Restoring database from $Path..." -ForegroundColor Cyan

# Use the backup container to decompress and the db container to restore
# This avoids needing gunzip or psql on the Windows host
docker exec -i mealplanplus_db_backup sh -c "gunzip -c /backups/$NormalizedFile" | docker exec -i mealplanplus_db psql -U mealplan -d mealplanplus

Write-Host "Restore complete." -ForegroundColor Green
