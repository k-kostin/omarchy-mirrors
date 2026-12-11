#!/usr/bin/env bash
# Build the two standalone NSH hosts and prepare the GitHub release asset.
set -euo pipefail
cd "$(dirname "$0")"
dist=.nsh/dist
mkdir -p "$dist"
nsh package Gui.tsx --target linux -o "$dist/gui"
nsh package App.tsx --target tui -o "$dist/tui"
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
for target in gui tui; do
  cp -a "$dist/$target/omarchy-mirrors" "$stage/$target"
  strip "$stage/$target/omarchymirrors"
done
asset=$dist/omarchy-mirrors-linux-x86_64.tar.gz
tar -czf "$asset" backend licenses -C "$stage" gui tui
sha256sum "$asset"
