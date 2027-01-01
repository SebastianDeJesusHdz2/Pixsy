#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
source_file=${1:-"$root/release/Pixsy-5.1.0.AppImage"}
destination="$HOME/.local/share/Tesela"
applications="$HOME/.local/share/applications"
test -s "$source_file" || { echo "No se encontró $source_file" >&2; exit 1; }
mkdir -p "$destination" "$applications"
tmp=$(mktemp "$destination/.install-XXXXXXXX")
trap 'rm -f "$tmp"' EXIT
cp "$source_file" "$tmp"
chmod 755 "$tmp"
mv -f "$tmp" "$destination/Tesela.AppImage"
cp "$root/assets/icon.png" "$destination/icon.png"
cat > "$applications/tesela.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Pixsy
Comment=Editor de pixel art y animación
Exec="$destination/Tesela.AppImage"
Icon=$destination/icon.png
Terminal=false
Categories=Graphics;2DGraphics;RasterGraphics;
DESKTOP
echo "Pixsy instalado en $destination/Tesela.AppImage"
