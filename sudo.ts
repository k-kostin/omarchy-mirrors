import os from "os";
import process from "process";

import type { Mode } from "./mirrors";

const HOME = os.homedir();
export const HOOK = `${HOME}/.config/omarchy/hooks/pre-refresh-pacman.d/10-cn-mirrors`;
export const HOOK_FLAG = `${HOME}/.config/omarchy/cn-mirrors.disabled`;
const CN_MIRRORS = `${HOME}/.local/bin/cn-mirrors`;

const SUDO = "/usr/bin/sudo";
const ENV = "/usr/bin/env";

/** Turns sudo's stderr into one readable line. */
export function sudoMessage(text: string): string {
  if (/incorrect password|try again|authentication failure|неверн.*парол|попробуйте (ещё|еще|снова)/i.test(text))
    return "Неверный пароль sudo.";
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !line.startsWith("[sudo]"))
    .join(" ")
    .replace(/^sudo:\s*/, "");
}

/**
 * Runs `cn-mirrors <mode>` as root. The password goes to sudo's stdin, so the
 * caller never needs a terminal or a graphical prompt.
 */
export function runSudo(mode: Mode, password: string): Promise<{ code: number | null; output: string }> {
  return new Promise((resolve, reject) => {
    let stderr = "";
    let settled = false;

    try {
      const child = process.spawn(
        SUDO,
        ["-k", "-S", "-p", "", "--", ENV, `HOME=${HOME}`, CN_MIRRORS, mode],
        { stdin: "pipe", timeoutMs: 180_000 },
      );

      child.on("stderr", (text) => {
        stderr += text;
      });
      child.on("exit", (result) => {
        if (settled) return;
        settled = true;
        if (result.error) {
          reject(new Error(result.error));
        } else {
          resolve({ code: result.code ?? null, output: stderr.trim() });
        }
      });

      child.write(`${password}\n`);
      child.end();
    } catch (reason) {
      reject(reason);
    }
  });
}
