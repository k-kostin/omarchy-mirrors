#!/bin/bash
# Exercise installed channel detection and both scripts on private copies only.
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export HOME=$work PATH=$work:/usr/bin
hook=$HOME/.config/omarchy/hooks/pre-refresh-pacman.d/10-cn-mirrors
cli=$HOME/.local/bin/cn-mirrors
mkdir -p "$(dirname "$hook")" "$(dirname "$cli")" "$work/etc/pacman.d"
cp backend/10-cn-mirrors "$hook"
sed "s|/etc/|$work/etc/|g;s|sudo \"\$@\"|\"\$@\"|" backend/cn-mirrors > "$cli"
sed "s|/etc/|$work/etc/|g" /usr/bin/omarchy-version-channel > "$work/omarchy-version-channel"
chmod +x "$cli" "$work/omarchy-version-channel"
conf=$work/etc/pacman.conf
list=$work/etc/pacman.d/mirrorlist
for ch in stable rc edge; do
  host=$ch-mirror
  if [[ $ch == edge ]]; then host=mirror; fi
  sed "s|/stable/|/$ch/|g; /Server = https:\/\/pkgs.omarchy.cn/d" /etc/pacman.conf > "$conf"
  printf '[other]\nServer = https://pkgs.omarchy.cn/stable/$arch\n' >> "$conf"
  printf '# Server = https://mirror.omarchy.org/$repo/os/$arch\nServer = https://%s.omarchy.org/$repo/os/$arch\n' "$host" > "$list"
  cp "$conf" "$work/original"
  cp "$list" "$work/list"
  sed -i '1iServer = https://rc-mirror.omarchy.cn/$repo/os/$arch' "$list"
  "$cli" cn
  [[ $(omarchy-version-channel) == "$ch" ]]
  [[ $(grep -c '\.cn/' "$list") == 1 ]]
  grep -Fq "Server = https://$host.omarchy.cn/" "$list"
  grep -Fq "Server = https://pkgs.omarchy.cn/$ch/" "$conf"
  sha256sum "$conf" "$list" > "$work/check"
  "$hook"
  sha256sum -c "$work/check"
  cp "$work/original" "$conf"
  cp "$work/list" "$list"
  "$hook"
  sha256sum -c "$work/check"
  "$cli" org
  "$hook"
  cmp "$conf" "$work/original"
  cmp "$list" "$work/list"
done
[[ $(find "$work/etc" -name '*.cnbak-*' | wc -l) == 18 ]]
echo '# no server' > "$list"
if "$cli" cn; then exit 1; fi
cmp "$conf" "$work/original"
[[ -e $HOME/.config/omarchy/cn-mirrors.disabled ]]
echo "Backend tests passed"
