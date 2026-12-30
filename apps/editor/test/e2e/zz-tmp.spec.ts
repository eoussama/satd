import { expect, test } from "@playwright/test";
import { readText } from "./helpers/code.helper.ts";
import { readTextDraws } from "./helpers/document.helper.ts";
import { openEditor } from "./helpers/project.helper.ts";

for (const wait of [0, 300, 700, 1500]) {
  test(`half typed ${wait}`, async ({ page }) => {
    await openEditor(page);
    await page.keyboard.press("ControlOrMeta+j");
    const field = page.getByRole("textbox", { name: "Text of the document", exact: true });
    await field.fill("@name \"Bank\";\n$gold: #F2C14E;\n\na {\n  text: \"A\";\n  color: $gold;\n}\n\nb {\n  text: \"B\";\n  color: $gold;\n}\n");
    await expect.poll(async () => (await readTextDraws(page)).map(t => t.color.toString(16))).toEqual(["f2c14eff", "f2c14eff"]);
    await page.waitForTimeout(1500);
    await field.locator(".cm-line", { hasText: "$gold: " }).click();
    await page.keyboard.press("End"); await page.keyboard.press("ArrowLeft"); await page.keyboard.press("Backspace");
    await page.waitForTimeout(wait);
    const say = async (what: string): Promise<void> => console.log(wait, what, (await readText(page)).split("\n")[1], (await readTextDraws(page)).map(t => t.color.toString(16)).join(" "));
    await say("deleted"); await page.keyboard.type("F"); await page.waitForTimeout(400); await say("typed");
    await page.keyboard.press("ControlOrMeta+z"); await page.waitForTimeout(600); await say("undone");
    await page.keyboard.press("ControlOrMeta+z"); await page.waitForTimeout(600); await say("undone twice");
    await page.keyboard.press("ControlOrMeta+Shift+z"); await page.waitForTimeout(600); await say("redone");
  });
}
