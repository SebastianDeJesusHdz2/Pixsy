#!/usr/bin/env sh
set -eu

REPO="${1:-SebastianDeJesusHdz2/Tesela}"
INSTALL_DIR="$HOME/.local/share/Tesela"
API_URL="https://api.github.com/repos/$REPO/releases/latest"

echo "Consultando GitHub Releases para $REPO..."
DOWNLOAD_URL="$(curl -fsSL -H "User-Agent: Tesela-Linux-Updater/0.2.0.1" "$API_URL" \
  | grep -Eo 'https://[^"]+\.AppImage' \
  | head -n 1 || true)"

if [ -z "$DOWNLOAD_URL" ]; then
  echo "No se encontro un paquete .AppImage en el ultimo release de $REPO." >&2
  exit 1
fi

TMP_FILE="/tmp/Tesela-Update-$$.AppImage"
echo "Descargando $DOWNLOAD_URL..."
curl -fL "$DOWNLOAD_URL" -o "$TMP_FILE"
chmod +x "$TMP_FILE"

mkdir -p "$INSTALL_DIR"
mv "$TMP_FILE" "$INSTALL_DIR/Tesela.AppImage"
chmod +x "$INSTALL_DIR/Tesela.AppImage"

echo "Tesela actualizado correctamente en: $INSTALL_DIR/Tesela.AppImage"
