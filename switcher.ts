import os from "os";
import fs from "fs/promises";
import { effect, keymap, signal } from "nsh";
import process from "process";
import { inspect, labels, type Mode } from "./mirrors";
import { HOOK, HOOK_FLAG, runSudo, sudoMessage } from "./sudo";

async function readStatus() {
  const [conf, list, installed, disabled] = await Promise.all([
    fs.readFile("/etc/pacman.conf", "utf8"),
    fs.readFile("/etc/pacman.d/mirrorlist", "utf8"),
    fs.exists(HOOK),
    fs.exists(HOOK_FLAG),
  ]);
  return { ...inspect(conf, list, os.arch()), installed, enabled: installed && !disabled };
}

const quit = () => process.exit(0);

export function switcher(read = readStatus, run = runSudo) {
  const status = signal<Awaited<ReturnType<typeof readStatus>> | null>(null);
  const cursor = signal<Mode>("cn");
  const pending = signal<Mode | null>(null);
  const password = signal("");
  const busy = signal(false);
  const error = signal("");
  const active = () => status()?.active;
  const ready = () => !!active() && !!status()?.installed && !busy() && !pending();
  let root: { focus(): void } | null = null;

  function reset() {
    password.set("");
    pending.set(null);
    cursor.set(active() ?? "cn");
    root?.focus();
  }

  async function refresh() {
    try {
      status.set(await read());
    } catch {
      status.set(null);
      error.set("Не удалось прочитать настройки pacman. Проверь доступ к файлам.");
    }
    reset();
  }

  function choose(mode: Mode) {
    if (!ready() || mode === active()) return;
    error.set("");
    cursor.set(mode);
    pending.set(mode);
  }

  function cancel() {
    if (busy()) return;
    error.set("");
    reset();
  }

  async function apply(value = password()) {
    const mode = pending();
    if (!mode || busy()) return;
    if (!value || /[\r\n\0]/.test(value)) {
      error.set("Введи пароль sudo одной строкой.");
      return;
    }
    busy.set(true);
    password.set("");
    error.set("");
    try {
      const result = await run(mode, value);
      if (result.code !== 0) error.set(sudoMessage(result.output) || "Ошибка sudo.");
    } catch {
      error.set("Не удалось выполнить cn-mirrors через sudo.");
    } finally {
      await refresh();
      if (!error() && (active() !== mode || status()?.enabled !== (mode === "cn")))
        error.set("Не удалось подтвердить смену источника и состояние хука.");
      busy.set(false);
    }
  }

  effect(() => { void refresh(); });
  effect(() => pending() ? keymap.bind("escape", cancel, { when: "always", overFocused: true }) : keymap.bind("q", quit));

  function navigate(key: string) {
    if (pending()) return;
    if (["q", "й", "Й"].includes(key)) return quit();
    if (!ready()) return;
    if (["ArrowUp", "Up", "ArrowDown", "Down"].includes(key)) {
      error.set("");
      cursor.set(cursor() === "cn" ? "org" : "cn");
    }
    if (["Enter", " ", "Space"].includes(key)) choose(cursor());
  }

  function message() {
    const info = status();
    if (error()) return error();
    if (!info) return "Читаю настройки…";
    if (!info.active) return "Проверь серверы и канал в pacman.conf и mirrorlist.";
    if (!info.installed) return "Хук 10-cn-mirrors не найден.";
    if (busy()) return "Переключаю…";
    if (pending()) return "Переключить на " + labels[pending()!] + "?";
    if (info.enabled !== (info.active === "cn")) return "Хук не соответствует источнику.";
    return "";
  }

  function focus(node: typeof root) {
    root = node;
    if (!pending()) node?.focus();
  }

  const hookLabel = () => {
    const info = status();
    return info ? `хук ${!info.installed ? "отсутствует" : info.enabled ? "включён" : "выключен"}` : "";
  };
  const details = () => status() ? status()?.host + " · " + hookLabel() : "";
  const hint = () => busy() ? "" : pending() ? "Enter сменить · Esc отмена" :
    ready() ? "↑↓ выбор · Enter OK · q выход" : "q — выход";
  return { status, active, ready, cursor, pending, password, busy, error, choose, cancel,
    apply, navigate, message, focus, details, hookLabel, hint };
}
