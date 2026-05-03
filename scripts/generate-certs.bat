@echo off
REM Generate self-signed TLS certificates for local HTTPS development (Windows)
REM Requires OpenSSL to be available in PATH (comes with Git for Windows)

set CERT_DIR=%~dp0..\certs

if not exist "%CERT_DIR%" mkdir "%CERT_DIR%"

if exist "%CERT_DIR%\server.crt" (
    echo Certificates already exist in %CERT_DIR%
    echo To regenerate, delete the certs\ directory and run again.
    exit /b 0
)

echo Generating self-signed TLS certificate...
echo.

openssl req -x509 ^
  -newkey rsa:2048 ^
  -keyout "%CERT_DIR%\server.key" ^
  -out "%CERT_DIR%\server.crt" ^
  -days 365 ^
  -nodes ^
  -subj "/C=US/ST=Local/L=Local/O=MealPlanPlus/CN=localhost" ^
  -addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1,IP:::1"

echo.
echo Certificate generated successfully!
echo.
echo   Certificate: %CERT_DIR%\server.crt
echo   Private Key: %CERT_DIR%\server.key
echo   Valid for:   365 days
echo.
echo   To trust on Windows:
echo     1. Double-click server.crt
echo     2. Install Certificate ^> Local Machine
echo     3. Place in "Trusted Root Certification Authorities"
echo.
echo   Start the app with: docker compose up -d
echo   Access at: https://localhost
