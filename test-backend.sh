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
defaults=${OMARCHY_DEFAULTS:-/usr/share/omarchy/default}
for platform in x86_64 aarch64 aarch64-apple; do
  arch=${platform%-apple}
  printf '#!/bin/bash\necho %s\n' "$arch" > "$work/uname"
  chmod +x "$work/uname"
  dir=$defaults/pacman
  cn=$defaults/regions/cn/pacman
  if [[ $arch == aarch64 ]]; then dir+=/$platform; cn+=/$platform; fi
  for ch in stable rc edge; do
    cp "$dir/pacman-$ch.conf" "$conf"
    cp "$dir/mirrorlist-$ch" "$list"
    echo '# preserved' >> "$list"
    printf '[other]\nServer = https://pkgs.omarchy.cn/stable/$arch\n' >> "$conf"
    cp "$conf" "$work/original"
    cp "$list" "$work/list"
    "$cli" cn
    "$cli" cn
    [[ $(omarchy-version-channel) == "$ch" ]]
    grep -Fxqf "$cn/mirrorlist-$ch.prepend" "$list"
    grep -Fxqf "$cn/omarchy-$ch.prepend" "$conf"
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
    for bad in 'Server = https://example.org/' 'Include = /other' "$(grep '^Server' "$list")"; do
      cp "$work/list" "$list"
      echo "$bad" >> "$list"
      sha256sum "$conf" "$list" > "$work/check"
      if "$cli" cn; then exit 1; fi
      sha256sum -c "$work/check"
    done
  done
done
[[ $(find "$work/etc" -name '*.cnbak-*' | wc -l) == 54 ]]
echo '# no server' > "$list"
if "$cli" cn; then exit 1; fi
cmp "$conf" "$work/original"
[[ -e $HOME/.config/omarchy/cn-mirrors.disabled ]]
echo "Backend tests passed"
