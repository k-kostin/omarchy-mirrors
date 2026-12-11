import { mount, Text, View } from "nsh";
import { Caption, Omarchy } from "nsh-omarchy";
import type { Mode } from "./mirrors";
import { switcher } from "./switcher";

function App() {
  Omarchy.followSystem();
  const ui = switcher();

  function row(mode: Mode) {
    const selected = ui.cursor() === mode && !!ui.active();
    return (
      <Text class={selected ? "font-bold bg-primary text-primary-foreground" : "text-foreground"}>
        {` ${selected ? "❯" : " "} ${ui.active() === mode ? "[●]" : "[ ]"} ${mode === "cn" ? ".cn   Alibaba Cloud" : ".org  Cloudflare   "}  `}
      </Text>
    );
  }

  function onKey({ key, modifiers }: { key: string; modifiers: { control: boolean; alt: boolean; platform: boolean } }) {
    if (!ui.pending()) return ui.navigate(key);
    if (ui.busy()) return;
    if (key === "Escape") return ui.cancel();
    if (key === "Enter") return void ui.apply();
    const chars = Array.from(ui.password());
    if (key === "Backspace") return ui.password.set(chars.slice(0, -1).join(""));
    if (modifiers.control || modifiers.alt || modifiers.platform) return;
    const char = key === "Space" ? " " : key;
    if (Array.from(char).length === 1 && char >= " ") ui.password.set(ui.password() + char);
  }

  return (
    <View class="flex-1 bg-background p-4 gap-3 items-start" focusable ref={ui.focus}
      captureKeys={ui.pending() ? ["enter", "escape", "backspace"] : ["up", "down", "enter", "space"]}
      onKeyDown={onKey}>
      <Text class="font-bold text-primary">❯_  Omarchy Mirrors  <Text class="text-foreground">{ui.status()?.channel ?? "…"}</Text></Text>
      <Text> </Text>
      <View class="items-start">
        {row("cn")}
        {row("org")}
        <Text> </Text>
        <Caption>{ui.status()?.host}</Caption>
        <Caption>pacman · {ui.hookLabel()}</Caption>
      </View>
      <View>
        <Text class={ui.error() ? "text-destructive" : ""}>{ui.message() || " "}</Text>
        <Text>{ui.pending() && !ui.busy() ? "Пароль sudo: " + "•".repeat(Math.min(32, Array.from(ui.password()).length)) + "▏" : " "}</Text>
      </View>
      <Caption>{ui.hint()}</Caption>
    </View>
  );
}

mount(App);
