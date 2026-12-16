#!/usr/bin/env bash
set -euo pipefail

version=v0.2.0
die() { echo "$*" >&2; exit 1; }
(( EUID != 0 )) || die "Запусти установку без sudo."
arch=$(uname -m)
[[ $(uname -s) == Linux ]] && command -v omarchy-version-channel >/dev/null ||
  die "Нужна Omarchy."
case "$arch" in
  x86_64) machine=62; sha256=8e7bc91deb1c27ef8b83c8fce7fb71046ace4601f449e4f0ba23735b8b3bcfd0 ;;
  aarch64) machine=183; sha256=1b17441e8850363c7e58eda32a5056d08f5db25bd8486bf6c50524fc01a5d76c ;;
  *) die "Неподдерживаемая архитектура: $arch" ;;
esac
archive=omarchy-mirrors-linux-$arch.tar.gz
url=https://github.com/k-kostin/omarchy-mirrors/releases/download/$version/$archive
if [[ $# == 2 && $2 =~ ^[0-9a-f]{64}$ ]]; then
  sha256=$2
elif (( $# > 1 )); then
  die "install.sh [архив [SHA-256]]"
fi

bin=$HOME/.local/bin
share=$HOME/.local/share
app=$share/omarchy-mirrors
config=$HOME/.config/omarchy
hook=$config/hooks/pre-refresh-pacman.d/10-cn-mirrors
flag=$config/cn-mirrors.disabled
desktop=$share/applications/io.github.k_kostin.OmarchyMirrors.desktop
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT

if (( $# )); then
  cp -- "$1" "$work/$archive"
else
  curl -fL --retry 2 "$url" -o "$work/$archive"
fi
cd "$work"
echo "$sha256  $archive" | sha256sum --check -
tar -xzf "$archive" --no-same-owner
for target in gui tui; do
  [[ -x $target/omarchymirrors && -f $target/nsh/bundle.nshc ]] || die "Повреждён пакет $target."
  # ELF64 little-endian e_machine (EM_X86_64 or EM_AARCH64).
  [[ $(od -An -tu2 -j18 -N2 "$target/omarchymirrors") -eq $machine ]] ||
    die "Архитектура $target не совпадает с $arch."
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
