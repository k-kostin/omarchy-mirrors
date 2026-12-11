#!/usr/bin/env bash
set -euo pipefail

version=v0.1.0
archive=omarchy-mirrors-linux-x86_64.tar.gz
sha256=b3763617655452655c86464c6861e801cc7fb03de0da0f98c4e79b94620666df
url=https://github.com/k-kostin/omarchy-mirrors/releases/download/$version/$archive

die() { echo "$*" >&2; exit 1; }
(( EUID != 0 )) || die "Запусти установку без sudo."
[[ $(uname -sm) == 'Linux x86_64' ]] && command -v omarchy-version-channel >/dev/null ||
  die "Нужна Omarchy на x86_64."

bin=$HOME/.local/bin
share=$HOME/.local/share
app=$share/omarchy-mirrors
config=$HOME/.config/omarchy
hook=$config/hooks/pre-refresh-pacman.d/10-cn-mirrors
flag=$config/cn-mirrors.disabled
desktop=$share/applications/io.github.k_kostin.OmarchyMirrors.desktop
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT

if [[ $# == 1 ]]; then
  cp -- "$1" "$work/$archive"
else
  curl -fL --retry 2 "$url" -o "$work/$archive"
fi
cd "$work"
echo "$sha256  $archive" | sha256sum --check -
tar -xzf "$archive" --no-same-owner
for target in gui tui; do
  [[ -x $target/omarchymirrors && -f $target/nsh/bundle.nshc ]] || die "Повреждён пакет $target."
done

# Never enable the refresh hook as a side effect of a first install.
mkdir -p "$config" "$bin" "$share/applications" "${hook%/*}"
if [[ ! -e $hook && ! -e $flag ]]; then
  (set -C; : > "$flag")
fi
if [[ -e $app && ! -f $app/.installed ]]; then
  die "Каталог уже занят: $app"
fi
backup=$HOME/.local/state/omarchy-mirrors/$(date +%Y%m%d-%H%M%S-%N)
for file in "$bin/cn-mirrors" "$hook" "$desktop" "$bin/omarchy-mirrors" "$bin/omarchy-mirrors-tui"; do
  if [[ -e $file && ! -L $file ]]; then
    mkdir -p "$backup"
    cp -p "$file" "$backup/"
  fi
done

mkdir -p "$app"
touch "$app/.installed"
cp -a --remove-destination licenses "$app/"
for target in gui tui; do
  mkdir -p "$app/$target"
  cp -a --remove-destination "$target/." "$app/$target/"
done
install -m755 backend/cn-mirrors "$bin/cn-mirrors"
install -m755 backend/10-cn-mirrors "$hook"
ln -sfnT "$app/gui/omarchymirrors" "$bin/omarchy-mirrors"
ln -sfnT "$app/tui/omarchymirrors" "$bin/omarchy-mirrors-tui"
cat > "$desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Omarchy Mirrors
Comment=Выбор зеркал pacman для Omarchy
Exec="$bin/omarchy-mirrors"
Icon=network-server
Terminal=false
Categories=System;
Keywords=pacman;mirrors;зеркала;обновления;
StartupWMClass=io.github.k_kostin.OmarchyMirrors
DESKTOP
echo "Готово. Открой Omarchy Mirrors в меню приложений."
echo "В терминале: $bin/omarchy-mirrors-tui"
