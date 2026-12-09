#! /bin/sh
# Pack this script's directory regardless of the caller's cwd.
cd "$(dirname "$(readlink -f "$0")")" || exit 1
gnome-extensions pack -f \
  --extra-source=api \
  --extra-source=assets \
  --extra-source=models \
  --extra-source=utils \
  --extra-source=settings.js \
  --extra-source=stylesheet.css \
  --extra-source=LICENSE \
  --extra-source=README.md
