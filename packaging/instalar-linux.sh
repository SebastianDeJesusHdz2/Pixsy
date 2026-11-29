#!/usr/bin/env sh
set -eu

APP_IMAGE_SOURCE="${1:-./release/Tesela-0.2.0.1.AppImage}"
INSTALL_DIR="$HOME/.local/share/Tesela"
APPS_DIR="$HOME/.local/share/applications"
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

if [ ! -f "$APP_IMAGE_SOURCE" ]; then
  echo "No se encontro el AppImage en: $APP_IMAGE_SOURCE" >&2
  exit 1
fi

mkdir -p "$INSTALL_DIR" "$APPS_DIR"
cp "$APP_IMAGE_SOURCE" "$INSTALL_DIR/Tesela.AppImage"
chmod +x "$INSTALL_DIR/Tesela.AppImage"

if [ -f "$PROJECT_ROOT/assets/icon.png" ]; then
  cp "$PROJECT_ROOT/assets/icon.png" "$INSTALL_DIR/icon.png"
fi

cat > "$APPS_DIR/tesela.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Tesela
Comment=Estudio nativo de creacion y animacion de sprites y pixel art
Exec=$INSTALL_DIR/Tesela.AppImage
Icon=$INSTALL_DIR/icon.png
Terminal=false
Categories=Graphics;2DGraphics;RasterGraphics;
EOF

echo "Tesela instalado en: $INSTALL_DIR/Tesela.AppImage"
