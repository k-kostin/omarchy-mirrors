import { expect, open, test } from "nsh/test";

test("shows both sources and opens the password step for the inactive one", async () => {
  const app = await open("./Gui.tsx", { platform: "linux", width: 520, height: 480 });
  const buttons = (app.accessibility()?.children ?? []).filter(node => node.role === "button");
  const names = buttons.map(node => node.label);
  expect(names.some(name => name?.includes("Alibaba Cloud (.cn)"))).toBe(true);
  expect(names.some(name => name?.includes("Cloudflare (.org)"))).toBe(true);
  expect(names.filter(name => name?.startsWith("✓")).length).toBe(1);
  await app.press(names.includes("✓ Alibaba Cloud (.cn)") ? "Cloudflare" : "Alibaba Cloud");

  expect(app.texts().some((text) => text.includes("Отмена"))).toBe(true);
});

test("keyboard selects without applying and Escape resets focus", async () => {
  const app = await open("./Gui.tsx", { platform: "linux", width: 480, height: 480 });
  const prompt = () => app.texts().includes("Отмена");
  await app.keyboard.press("enter");
  expect(prompt()).toBe(false);
  await app.keyboard.press("up");
  expect(prompt()).toBe(false);
  await app.keyboard.press("enter");
  expect(prompt()).toBe(true);
  await app.type("Пароль sudo", "qй");
  await app.keyboard.press("escape");
  expect(prompt()).toBe(false);
  await app.keyboard.press("down");
  await app.keyboard.press("enter");
  expect(prompt()).toBe(true);
});
