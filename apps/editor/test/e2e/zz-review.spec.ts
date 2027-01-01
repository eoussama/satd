/* eslint-disable */
import { test, expect } from "@playwright/test";
import { canvasText, canvasToWindow, layer, property, readSteps, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { openEditor, shortcut } from "./helpers/project.helper.ts";

const LARGE = { position: { x: 60, y: 150 }, letterSize: { x: 0.6, y: 2.4 } };
const first = async (page: any) => (await readTextDraws(page))[0]?.text;
const words = (page: any) => page.evaluate("(({ typed }) => typed && typed.text.slice(typed.start, typed.end))(window.__SATD__.typing.getState())");
const dot = (page: any, l: string) => page.locator(`[data-dot="${l}"]`);
const said = (page: any) => page.evaluate("[...document.querySelectorAll('[data-slot=announcer] p')].map(p => p.textContent)");
const on = (page: any) => page.evaluate("[...document.querySelectorAll('[data-dot][aria-pressed=true]')].map(p => p.dataset.dot + ' ' + p.getAttribute('aria-label') + ' ' + p.querySelector('circle').getAttribute('fill'))");
const focus = (page: any) => page.evaluate("document.activeElement.dataset.dot ?? document.activeElement.dataset.slot ?? document.activeElement.tagName");
const set = async (page: any, text: string, change: any = {}) => { await setTextDraws(page, [{ name: "Title", text, ...LARGE, ...change }]); await layer(page, "Title").click(); };
const enter = async (page: any) => { await page.getByRole("application", { name: "Canvas" }).focus(); await page.keyboard.press("Enter"); await expect(canvasText(page)).toBeFocused(); await page.waitForTimeout(150); };
const at = async (page: any, start: number, length: number) => { await enter(page); await page.keyboard.press("PageUp"); for (let i = 0; i < start; i++) await page.keyboard.press("ArrowRight"); for (let i = 0; i < length; i++) await page.keyboard.press("Shift+ArrowRight"); await expect(page.locator("[data-slot=canvas-dots]")).toBeVisible(); };


const dots = (page: any) => page.locator("[data-slot=canvas-dots]");

test("the edges of the row", async ({ page }) => {
  await openEditor(page); await set(page, "one two three four five six", { position: { x: 200, y: 150 } }); const out: string[] = [];
  for (const [n, fx, fy, dx, dy] of [["corner", 0, 0, 2, 2], ["corner 4", 0, 0, 4, 4], ["left", 0, .5, 1, 0], ["left 2", 0, .5, 3, 0], ["top", .5, 0, 0, 1], ["bottom", .5, 1, 0, -1], ["right", 1, .5, -1, 0], ["between", 0, .5, 28, 0], ["between 2", 0, .5, 27, 0]] as any) {
    await set(page, "one two three four five six", { position: { x: 200, y: 150 } }); await enter(page); await expect(dots(page)).toBeVisible(); const b = (await dots(page).boundingBox())!;
    const x = b.x + b.width * fx + dx, y = b.y + b.height * fy + dy; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(150);
    out.push([n, JSON.stringify(b), await page.evaluate(`document.elementFromPoint(${x}, ${y})?.outerHTML.slice(0, 60)`), await words(page), await focus(page), await first(page)].join(" | ")); await page.keyboard.press("Escape");
  }
  console.log(out.join("\n"));
});
