#!/bin/sh
# Run the omarchy-mirrors GUI app (a normal desktop window).
set -e
cd "$(dirname "$0")"
exec "${NSH:-$HOME/.nsh/bin/nsh}" run Gui.tsx
