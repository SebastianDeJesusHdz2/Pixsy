#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
version=$(node -p "require('./package.json').version")
app="release/Pixsy-$version.AppImage"
installer="release/Pixsy-$version-linux-x64.run"
test -s "$app"
cat > "$installer" <<'HEADER'
#!/bin/sh
set -eu
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
line=$(awk '/^__PAYLOAD__$/ {print NR+1;exit}' "$0")
tail -n +"$line" "$0" | tar -x -C "$dir"
sh "$dir/packaging/instalar-linux.sh" "$dir"/release/*.AppImage
exit 0
__PAYLOAD__
HEADER
tar -cf - packaging/instalar-linux.sh assets/icon.png "$app" >> "$installer"
chmod +x "$installer"
