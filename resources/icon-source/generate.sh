#!/bin/bash
# Requires librsvg (rsvg-convert) and ImageMagick with WebP support.
set -euo pipefail

cd "$(dirname "$0")/../.."
for tool in rsvg-convert magick; do
  command -v "$tool" >/dev/null || { echo "Missing $tool" >&2; exit 1; }
done
tmp_dir=$(mktemp -d)
trap 'rm -rf "$tmp_dir"' EXIT

# Keep the default icon in sync with the published brand exports.
cp assets/icons/icon.icns resources/build/icon.icns
cp assets/icons/icon.ico resources/build/icon.ico
cp assets/icons/icon.png resources/icon-mac.png
for target in resources/build/icon.png resources/icon.png; do
  cp assets/icons/icon-fullbleed.png "$target"
done

# The menu item stays 22 pt wide with an 18 × 16 pt visible mark.
rsvg-convert assets/manta-mark-mono.svg --page-width 22 --page-height 18 --width 19.8 \
  --left 1.1 --top 0.28 -o resources/tray/orca-menu-barTemplate.png
rsvg-convert assets/manta-mark-mono.svg --page-width 44 --page-height 36 --width 39.6 \
  --left 2.2 --top 0.56 -o resources/tray/orca-menu-barTemplate@2x.png

render_tile() {
  rsvg-convert --stylesheet "$tmp_dir/tile.css" --page-width 1024 --page-height 1024 \
    --width "$1" --left "$2" --top "$2" resources/icon-source/manta.svg
}

for theme in blue watercolor; do
  if [[ "$theme" == blue ]]; then
    echo '#paint { fill: url(#blue) }' > "$tmp_dir/tile.css"
  else
    echo '#paint { fill: url(#sea); filter: url(#wash) }' > "$tmp_dir/tile.css"
  fi
  icon="resources/app-icons/manta-$theme"
  render_tile 1024 0 > "$icon.png"
  render_tile 824 100 > "$icon-mac.png"
  magick "$icon.png" -resize 256x256 -strip -quality 94 \
    "src/renderer/src/assets/app-icons/manta-$theme-preview.webp"
done

# iOS supplies the corner mask. Android adaptive icons need a separate safe foreground.
echo '#background { clip-path: none } #rim { display: none }' > "$tmp_dir/tile.css"
render_tile 1024 0 | magick png:- -alpha off -strip PNG24:mobile/assets/icon.png
echo '#background { display: none }' > "$tmp_dir/tile.css"
render_tile 720 152 > mobile/assets/adaptive-icon.png
rsvg-convert -w 400 resources/logo.svg -o mobile/assets/splash-icon.png
rsvg-convert -w 52 --page-width 56 --page-height 56 --left 2 --top 5 resources/logo.svg \
  -o mobile/assets/notification-icon.png
cp assets/icons/png/48x48.png mobile/assets/favicon.png
