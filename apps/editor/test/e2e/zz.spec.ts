import { test } from "@playwright/test";
import { tool } from "./helpers/document.helper.ts";
import { openEditor } from "./helpers/project.helper.ts";
for (let n = 0; n < 24; n++) test("t" + n, async ({ page }) => {
  await openEditor(page); await tool(page, "Sprite").focus();
  await page.evaluate(`(() => { window.__log = []; const t0 = performance.now(); const w = e => { const a = document.activeElement; return a?.tagName + ":" + (a?.getAttribute("aria-label") ?? a?.dataset.slot ?? ""); };
    for (const k of ["keydown", "focusin", "focusout"]) document.addEventListener(k, e => window.__log.push(Math.round(performance.now() - t0) + " " + k + " " + (e.key ?? (e.target.tagName + ":" + (e.target.getAttribute("aria-label") ?? e.target.dataset.slot ?? ""))) + " @" + w() + " opts" + document.querySelectorAll("[role=option]").length), true); })()`);
  await page.keyboard.press("Enter"); await page.locator("[data-slot=popover-content] input").and(page.locator(":focus")).waitFor();
  await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await page.waitForTimeout(1500);
  const ok = await page.evaluate("document.activeElement?.getAttribute('aria-label') === 'Canvas'");
  console.log(ok ? "OK" : "BAD " + (await page.evaluate<string[]>("window.__log")).join("\n   "));
});
