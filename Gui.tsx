import { mount, Text, View, windowSize } from "nsh";
import { Badge, Button, Caption, Icon, Input, Keycap, Omarchy, Separator } from "nsh-omarchy";
import { labels, type Mode } from "./mirrors";
import { switcher } from "./switcher";

function Gui() {
  Omarchy.followSystem();
  const ui = switcher();
  const narrow = () => windowSize().width < 400;
  const short = () => windowSize().height < 390;

  function source(mode: Mode) {
    const active = ui.active() === mode;
    const selected = ui.cursor() === mode && !!ui.active();
    return (
      <View role="button" accessibilityLabel={(active ? "✓ " : "") + labels[mode]} disabled={!ui.ready()}
        onPress={() => ui.choose(mode)}
        class={`flex-row items-center gap-4 px-4 ${short() ? "h-12" : "h-16"} border ${selected
          ? "border-primary bg-primary" : "border-border hover:bg-muted"}`}>
        <Text class={`font-mono text-lg font-bold ${selected ? "text-primary-foreground" : "text-primary"}`}>
          {mode === "cn" ? ".cn " : ".org"}
        </Text>
        <Text class={`flex-1 text-base font-semibold ${selected ? "text-primary-foreground" : "text-foreground"}`}>
          {mode === "cn" ? "Alibaba Cloud" : "Cloudflare"}
        </Text>
        {active ? <Text class={selected ? "text-primary-foreground font-bold" : "text-primary font-bold"}>✓</Text> : null}
      </View>
    );
  }

  return (
    <View class={`flex-1 bg-background items-center justify-center ${narrow() ? "px-3" : "px-6"}`} focusable ref={ui.focus}
      captureKeys={ui.pending() ? "none" : ["up", "down", "enter", "space"]}
      onKeyDown={({ key }) => ui.navigate(key)}>
      <View class={`w-full max-w-sm ${short() ? "gap-2" : "gap-4"}`}>
        <View class="flex-row items-center gap-3">
          <Icon name="terminal" class="text-primary" size={24} />
          <Text class="font-bold text-foreground flex-1 text-xl">Omarchy Mirrors</Text>
          {narrow() ? null : <Caption>pacman</Caption>}
          <Badge label={ui.status()?.channel ?? "…"} variant="primary" outline />
        </View>
        <View class="gap-2">
          {source("cn")}
          {source("org")}
        </View>
        <View class="flex-row items-center gap-2">
          <Icon name="link" class="text-primary" size={15} />
          <Caption>{ui.details()}</Caption>
        </View>
        <Separator />
        <View class="h-28 gap-2">
          {ui.message() ? <Text class={ui.error() ? "text-destructive" : "text-foreground"}>{ui.message()}</Text> : null}
          {ui.pending() && !ui.busy() ? (
            <View class="gap-2">
              <Input masked autoFocus value={ui.password()} placeholder="Пароль sudo"
                onChange={({ value }) => ui.password.set(value)}
                onSubmit={({ value }) => void ui.apply(value)} />
              <View class="flex-row items-center gap-2">
                <Button label="Переключить" variant="primary" disabled={!ui.password()}
                  onPress={() => void ui.apply()} />
                <Button label="Отмена" variant="ghost" onPress={ui.cancel} />
                <Keycap key="esc" />
              </View>
            </View>
          ) : ui.ready() ? (
            <View class="flex-row items-center justify-between">
              <View class="flex-row items-center gap-1">
                <Keycap key="↑" /><Keycap key="↓" /><Caption>Выбор</Caption>
              </View>
              <View class="flex-row items-center gap-1">
                <Keycap key="enter" /><Caption>Переключить</Caption>
              </View>
              <View class="flex-row items-center gap-1">
                <Keycap key="q" /><Caption>Выход</Caption>
              </View>
            </View>
          ) : <Caption>{ui.hint()}</Caption>}
        </View>
      </View>
    </View>
  );
}

mount(Gui);
