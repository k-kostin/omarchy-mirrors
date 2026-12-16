import { expect, open, test } from "nsh/test";
import { inspect } from "./mirrors";
import { sudoMessage } from "./sudo";

for (const [channel, host] of [["stable", "stable-mirror"], ["rc", "rc-mirror"], ["edge", "mirror"]]) {
  test(channel + " checks section, order, fallback and channel", () => {
    const org = `Server = https://pkgs.omarchy.org/${channel}/$arch\n`;
    const list = `Server = https://${host}.omarchy.org/$repo/os/$arch\n`;
    const cn = org.replace(".org", ".cn");
    const first = list.replace(".org", ".cn");
    const header = "[other]\n" + cn + "[omarchy]\n# " + cn;
    expect(inspect(header + org, "# " + first + list).active).toBe("org");
    expect(inspect(header + cn + org, first + list).active).toBe("cn");
    expect(inspect(header + org + cn, list + first).active).toBe(null);
    const arm = list.replace(host, "arm-" + host).replace("$repo/os/$arch", "$arch/$repo");
    expect(inspect(header + org, arm).active).toBe("org");
    expect(inspect(header + org, arm, "x86_64").active).toBe(null);
    expect(inspect(header + org, list, "aarch64").active).toBe(null);
    expect(inspect(header + cn + org, arm.replace(".org", ".cn") + arm).active).toBe("cn");
    expect(inspect(header + org, list.replace(host, "arm-" + host)).active).toBe(null);
    expect(inspect(header + cn + org, list).active).toBe(null);
    expect(inspect(header + cn, first).active).toBe(null);
    expect(inspect(header + org, list.replace(host, "foreign")).active).toBe(null);
    expect(inspect("", "").active).toBe(null);
  });
}

test("short authentication error", () => {
  expect(sudoMessage("Sorry, try again.\nsudo: 1 incorrect password attempt")).toBe("Неверный пароль sudo.");
});

test("terminal keeps the active marker while moving and masks typing", async () => {
  const app = await open("./App.tsx", { platform: "linux", width: 720, height: 420 });
  const selected = () => app.texts().some(line => line.includes("❯ [●]"));
  expect(selected()).toBe(true);
  await app.keyboard.press("down");
  expect(selected()).toBe(false);
  await app.keyboard.press("enter");
  await app.keyboard.press("q");
  expect(app.texts().some(line => line.includes("Пароль sudo: •"))).toBe(true);
  await app.keyboard.press("escape");
  expect(selected()).toBe(true);
});
