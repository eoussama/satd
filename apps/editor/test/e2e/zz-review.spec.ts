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


const undo = "ControlOrMeta+z";
test("green again and again", async ({ page }) => {
  await openEditor(page); await set(page, "one two three"); await at(page, 4, 3); const out: string[] = []; const say = async (w: any) => out.push([w, await first(page), "|", await words(page), "|", await on(page), "|", await focus(page), "|", (await said(page) as any).at(-1)].join(" "));
  for (let i = 0; i < 6; i++) { await dot(page, "g").click(); await page.waitForTimeout(150); await say(i); }
  for (let i = 0; i < 7; i++) { await page.keyboard.press(undo); await page.waitForTimeout(150); await say("undo"); }
  for (let i = 0; i < 7; i++) { await page.keyboard.press(shortcut("Control+y", "Meta+Shift+z")); await page.waitForTimeout(150); await say("redo"); }
  for (let i = 0; i < 2; i++) await page.keyboard.press(undo); await page.waitForTimeout(150); await say("undo"); await page.keyboard.type("x"); await page.waitForTimeout(150); await say("typed");
  console.log("CANVAS\n" + out.join("\n"));
});
test("a word at the start of a line", async ({ page }) => {
  await openEditor(page); await set(page, "You are wanted by the police", { textSize: { x: 260, y: 0 } }); const out: string[] = [];
  await at(page, 18, 3); for (let i = 0; i < 5; i++) { await dot(page, "p").click(); await page.waitForTimeout(150); out.push([await first(page), "|", await words(page), "|", await on(page), "|", (await said(page) as any).at(-1)].join(" ")); }
  for (let i = 0; i < 6; i++) { await page.keyboard.press(undo); await page.waitForTimeout(150); out.push(["undo", await first(page), "|", await words(page), "|", await on(page)].join(" ")); }
  console.log("LINE\n" + out.join("\n"));
});
test("in the panel", async ({ page }) => {
  await openEditor(page); await set(page, "one two three"); const out: string[] = [];
  const f = property(page, "Text"); await f.click(); await page.keyboard.press("ControlOrMeta+a"); await page.keyboard.press("ArrowRight"); for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowLeft"); for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+ArrowLeft");
  const sel = () => f.evaluate((e: any) => e.value.slice(e.selectionStart, e.selectionEnd)); await page.waitForTimeout(150); const say = async (w: string) => out.push([w, await first(page), "|", await sel(), "|", await on(page), "|", await focus(page)].join(" "));
  for (const d of ["p", "g", "g", "y", "y", "r"]) { await dot(page, d).click(); await page.waitForTimeout(150); await say(d); }
  for (let i = 0; i < 7; i++) { await page.keyboard.press(undo); await page.waitForTimeout(150); await say("undo"); }
  for (let i = 0; i < 7; i++) { await page.keyboard.press(shortcut("Control+y", "Meta+Shift+z")); await page.waitForTimeout(150); await say("redo"); }
  for (let i = 0; i < 2; i++) await page.keyboard.press(undo); await page.waitForTimeout(150); await say("undo"); await page.keyboard.type("x"); await page.waitForTimeout(150); await say("typed");
  console.log("PANEL\n" + out.join("\n"));
});
test("with the keys", async ({ page }) => {
  await openEditor(page); await set(page, "one two three"); await at(page, 0, 3); const out: string[] = [];
  await command(page, "~y~", /^Color the selected words/); await expect(dot(page, "own")).toBeFocused();
  for (const key of ["ArrowRight", "Enter", "Enter", "Space", "ArrowRight", "Enter", undo, undo, undo, undo, undo, "Enter", "Delete", "a", "Escape", "x"]) { await page.keyboard.press(key); await page.waitForTimeout(200); out.push([key, await first(page), "|", await words(page), "|", await focus(page), "|", await on(page), "| said", (await said(page) as any).at(-1)].join(" ")); }
  console.log("KEYS\n" + out.join("\n"));
});
