#!/usr/bin/env bash
#
# Generate PNG icons from SVG for Chrome extension
# Requires ImageMagick (convert command)
#
# Install on Rocky Linux:
#   sudo dnf install ImageMagick
#

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# Check if ImageMagick is installed
if ! command -v convert &> /dev/null; then
    echo "ImageMagick is not installed. Install it with:"
    echo "  sudo dnf install ImageMagick"
    echo ""
    echo "Creating placeholder icons using pure bash..."

    # Create minimal valid PNG files (1x1 blue pixel, will be scaled by browser)
    # These are base64-encoded minimal PNG files with blue color

    # 16x16 PNG (base64)
    echo "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAKklEQVR42mNgGLTg/38Q+P+fAU0IAjYMCWwKiDKAKBdQxQVUCYNBHQYAaK4HPiSqJjMAAAAASUVORK5CYII=" | base64 -d > icon16.png

    # 48x48 PNG (base64)
    echo "iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAAPklEQVR42mNgGLTg/38Q+P+fAU0IAjYMCWwKiDKAKBdQxQVUCYNBHQZDPwyGfhoM/TQY+mEwDIJoGLRhAAArOBMR9F+BEAAAAABJRU5ErkJggg==" | base64 -d > icon48.png

    # 128x128 PNG (base64)
    echo "iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAAUklEQVR42u3BMQEAAADCoPVPbQ0PoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOA1ACgAASDr2cwAAAAASUVORK5CYII=" | base64 -d > icon128.png

    echo "Created placeholder icons. For better icons, install ImageMagick and re-run."
    exit 0
fi

# SVG source (inline)
create_svg() {
    local size=$1
    local font_size=$((size * 10 / 16))
    local text_y=$((size * 12 / 16))

    cat << EOF
<svg xmlns="http://www.w3.org/2000/svg" width="$size" height="$size" viewBox="0 0 $size $size">
  <rect width="$size" height="$size" rx="$((size/8))" fill="#3b82f6"/>
  <text x="$((size/2))" y="$text_y" text-anchor="middle" font-size="$font_size" font-weight="bold" font-family="Arial, sans-serif" fill="white">AI</text>
</svg>
EOF
}

# Generate icons
for size in 16 48 128; do
    create_svg $size > "icon${size}.svg"
    convert "icon${size}.svg" -resize ${size}x${size} "icon${size}.png"
    rm "icon${size}.svg"
    echo "Generated icon${size}.png"
done

echo "Done! Icons generated successfully."
