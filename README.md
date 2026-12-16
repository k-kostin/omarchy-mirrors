# Omarchy Mirrors

Переключатель зеркал **pacman** для Omarchy. Если обновления через Cloudflare
медленные или недоступны, выбери Alibaba Cloud. Регион Omarchy, VPN и настройки
Python, Node.js, Rust и Go останутся прежними.

![Окно и терминал Omarchy Mirrors](interfaces.png)

[Обычное окно](gui-preview.png) · [Ввод пароля](gui-password.png)

## Установка

Поддерживаются **Linux x86_64 и ARM64 (aarch64)**. В Try Omarchy на Apple Silicon
запускай команду в терминале гостевой Omarchy. Установка и обновление выполняются без sudo.

```bash
curl -fsSL https://raw.githubusercontent.com/k-kostin/omarchy-mirrors/main/install.sh | bash
```

[Установщик](install.sh) сам определяет архитектуру, скачивает сборку, сверяет SHA-256 и добавляет
приложение в меню. NSH и Rust устанавливать не нужно. Для обновления повтори
команду. Установка не меняет серверы pacman.

## Как пользоваться

1. Открой **Omarchy Mirrors** в меню приложений или запусти
   `omarchy-mirrors-tui` в терминале.
2. Выбери источник мышью или стрелками и нажми Enter.
3. Введи пароль sudo внутри приложения. Esc отменяет выбор, q закрывает приложение.

**Alibaba Cloud** ставит `.cn` перед штатными `.org`. Если первое зеркало
недоступно, pacman может обратиться к резервному. **Cloudflare** возвращает
штатные `.org` и выключает хук. Галочка или `[●]` показывает текущий источник.

Проверить настройки можно командой `cn-mirrors status`. Для переключения
из командной строки есть `cn-mirrors cn` и `cn-mirrors org`.

## Что меняется в системе

- Поддерживаются штатные конфигурации **stable**, **rc** и **edge**.
- При переключении [cn-mirrors](backend/cn-mirrors) правит `/etc/pacman.conf`
  и `/etc/pacman.d/mirrorlist`. Перед записью создаёт рядом копии
  `.cnbak-<время>`. При сбое проверь оба файла.
- [Хук](backend/10-cn-mirrors) в `~/.config/omarchy/hooks/pre-refresh-pacman.d/`
  возвращает зеркала Alibaba после смены канала. На новой установке он
  выключен до первого выбора Alibaba.
- Приложение хранится в `~/.local/share/omarchy-mirrors`, команды — в
  `~/.local/bin`. Перед вводом пароля учитывай, что sudo запускает
  пользовательский скрипт `~/.local/bin/cn-mirrors` с правами root.

## Для разработки

Проверено с NSH 0.9.0 и nsh-omarchy 0.4.0. Из корня проекта:

```bash
./run-gui.sh           # окно
./run.sh               # терминал
nsh check
nsh test
nsh test --target tui
./test-backend.sh      # проверка на копиях конфигов
```

Тесты экранов ожидают установленный хук и согласованные настройки pacman.

## Архитектуры и сборка

Готовые архивы и файл `SHA256SUMS` доступны в [релизах](https://github.com/k-kostin/omarchy-mirrors/releases/latest).
ARM64 проверена в Try Omarchy на канале rc. Вариант `aarch64-apple` проверен на копиях конфигов.

В ARM-зеркалах перед именем хоста стоит `arm-`, а путь имеет вид
`$arch/$repo`. Например, для rc это `https://arm-rc-mirror.omarchy.cn/$arch/$repo`.
Для edge используется `arm-mirror`, для stable — `arm-stable-mirror`.
На x86_64 сохраняется `$repo/os/$arch`. Для пакетов Omarchy на обеих
архитектурах используется `pkgs.omarchy.cn/<канал>/$arch` с резервным .org.
Скрипт сверяет серверы с `uname -m` и каналом. Дополнительные директивы
в mirrorlist или секции [omarchy] требуют ручной проверки.

Для нативной сборки запусти `./package.sh` на целевой архитектуре.
Архив и его контрольная сумма появятся соответственно в `.nsh/dist/`
и выводе команды. Для тестов с шаблонами из репозитория Omarchy укажи
`OMARCHY_DEFAULTS=/путь/к/omarchy/default ./test-backend.sh`.
