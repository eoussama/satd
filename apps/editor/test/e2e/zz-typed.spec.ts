import { expect, test } from "@playwright/test";

import { addTextDraw } from "./helpers/document.helper.ts";
import { openEditor, withoutFilePickers } from "./helpers/project.helper.ts";

for (const rate of [1, 6, 20]) {
  for (let run = 0; run < 5; run++) {
    test(`typed at ${rate}, ${run}`, async ({ page }) => {
      test.setTimeout(120_000);
      await withoutFilePickers(page);
      await openEditor(page);
      await addTextDraw(page);
      const cdp = await page.context().newCDPSession(page);
      const across = page.getByRole("spinbutton", { name: "Position X", includeHidden: true });
      await across.fill("12");
      await cdp.send("Emulation.setCPUThrottlingRate", { rate });
      const sent: Array<Promise<unknown>> = [];
      const key = (k: string, code: string, vk: number, modifiers = 0): void => {
        const text = modifiers === 0 ? k : undefined;
        sent.push(cdp.send("Input.dispatchKeyEvent", { type: text === undefined ? "rawKeyDown" : "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers, ...(text === undefined ? {} : { text }) }));
        sent.push(cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers }));
      };
      key("k", "KeyK", 75, 2);
      for (const k of "save file") {
        key(k, k === " " ? "Space" : `Key${k.toUpperCase()}`, k === " " ? 32 : k.toUpperCase().charCodeAt(0));
      }
      await Promise.all(sent);
      await page.waitForTimeout(500);
      const [x, menu] = [await across.inputValue(), await page.locator("[data-command-menu] input").inputValue()];
      console.log("@", rate, run, "X:", JSON.stringify(x), "menu:", JSON.stringify(menu));
      expect([x, menu]).toEqual(["12", "save file"]);
    });
  }
}
