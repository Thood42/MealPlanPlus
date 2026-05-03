#!/bin/sh
# Generate self-signed TLS certificates for local HTTPS development
# Certificates are placed in ./certs/ directory

set -e

CERT_DIR="$(dirname "$0")/../certs"
mkdir -p "$CERT_DIR"

# Check if certs already exist
if [ -f "$CERT_DIR/server.crt" ] && [ -f "$CERT_DIR/server.key" ]; then
  echo "✓ Certificates already exist in $CERT_DIR"
  echo "  To regenerate, delete certs/ directory and run again."
  exit 0
fi

echo "Generating self-signed TLS certificate..."
echo ""

# Generate a private key and self-signed certificate
# Valid for 365 days, with Subject Alternative Names for localhost
openssl req -x509 \
  -newkey rsa:2048 \
  -keyout "$CERT_DIR/server.key" \
  -out "$CERT_DIR/server.crt" \
  -days 365 \
  -nodes \
  -subj "/C=US/ST=Local/L=Local/O=MealPlanPlus/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,DNS:*.localhost,IP:127.0.0.1,IP:::1"

echo ""
echo "✓ Certificate generated successfully!"
echo ""
echo "  Certificate: $CERT_DIR/server.crt"
echo "  Private Key: $CERT_DIR/server.key"
echo "  Valid for:   365 days"
echo "  Domains:     localhost, 127.0.0.1"
echo ""
echo "  Your browser will show a security warning since this is self-signed."
echo "  To trust it on Windows, double-click server.crt → Install Certificate"
echo "  → Local Machine → Trusted Root Certification Authorities."
echo ""
echo "  Start the app with: docker compose up -d"
echo "  Access at: https://localhost"
