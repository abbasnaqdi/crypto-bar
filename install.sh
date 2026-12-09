#!/bin/bash
set -e

UUID="crypto@abbasnaqdi.com"
INSTALL_DIR="$HOME/.local/share/gnome-shell/extensions/$UUID"
SCHEMA_DIR="schemas"

# Operate on this script's repository regardless of the caller's cwd.
cd "$(dirname "$(readlink -f "$0")")" || exit 1

echo "Building and compiling schemas..."
if command -v glib-compile-schemas &> /dev/null; then
  glib-compile-schemas "$SCHEMA_DIR"
else
  echo "glib-compile-schemas not found. Installing without local schema compilation..."
fi

echo "Installing extension to $INSTALL_DIR..."
# Remove old installation if exists for a clean update
if [ -d "$INSTALL_DIR" ]; then
  echo "Existing installation found. Updating..."
  rm -rf "$INSTALL_DIR"
fi

mkdir -p "$INSTALL_DIR"
# Copy all contents to the extension directory
# Skip tooling directories (git, codegraph, mimocode) that are not needed at runtime
if rsync --version >/dev/null 2>&1; then
  rsync -a --exclude '.git' --exclude '.codegraph' --exclude '.mimocode' --exclude '.agents' --exclude '.claude' --exclude '.codex' --exclude '.remember' --exclude '*.zip' --exclude 'fix_dconf.js' ./ "$INSTALL_DIR/"
else
  cp -r ./[!.]* "$INSTALL_DIR/"
fi

# Make sure schemas in target directory are properly compiled
if command -v glib-compile-schemas &> /dev/null; then
  glib-compile-schemas "$INSTALL_DIR/schemas/"
fi

echo "Activating extension..."
if command -v gnome-extensions &> /dev/null; then
  # Enable it
  gnome-extensions enable "$UUID" || echo "Note: gnome-extensions could not enable it right now. You may need to restart GNOME Shell (Alt+F2 -> r) or log out/in."
else
  echo "gnome-extensions tool not found. Please enable it via GNOME Extensions app."
fi

echo "Installation complete! To apply changes, you might need to restart GNOME Shell."
