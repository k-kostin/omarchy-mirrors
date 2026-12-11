#!/bin/sh
# Run the omarchy-mirrors TUI app.
set -e
cd "$(dirname "$0")"
exec "${NSH:-$HOME/.nsh/bin/nsh}" run --target tui
