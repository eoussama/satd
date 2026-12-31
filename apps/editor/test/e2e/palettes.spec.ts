import type { Locator, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";
import { EFont } from "@satd/model";

import { openText, readText } from "./helpers/code.helper.ts";
import { addTextDraw, canvasToWindow, layer, property, readSteps, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { changeGold, followGold, keepShop, readColors } from "./helpers/palette.helper.ts";
import { openEditor, openRecent, pickFromMenu, renameDocument, tab, waitUntilSaved } from "./helpers/project.helper.ts";
import { readTextDraw } from "./helpers/tool.helper.ts";



const [GOLD, RED] = ["f2c14eff gold", "ff0000ff gold"];

/**
 * @description
 * Find the swatch that opens the picker of the text color of what is selected
 *
 * @param page - The page the editor is on
 * @returns The swatch
 */
function swatch(page: Page): Locator {
  return page.getByRole("button", { name: "Pick the color", exact: true });
}

/**
 * @description
 * Find the picker of that color once it is open
 *
 * @param page - The page the editor is on
 * @returns The picker
 */
function picker(page: Page): Locator {
  return page.getByRole("dialog", { name: "Color" });
}

test.describe("palettes", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await addTextDraw(page);
    await renameDocument(page, "Shop");
    await followGold(page);
    await waitUntilSaved(page);
  });

  /**
   * @description
   * Open a project of its own with one text that follows the gold, on a tab beside the others
   *
   * @param page - The page the editor is on
   * @param name - What it is called
   * @returns A promise that settles once the browser has it
   */
  async function openBeside(page: Page, name: string): Promise<void> {
    await pickFromMenu(page, "New project");
    await addTextDraw(page);
    await renameDocument(page, name);
    await followGold(page);
    await waitUntilSaved(page);
  }

  test("have a color that is changed change in every tab and window, and go back with one undo", async ({ page, context }) => {
    await openBeside(page, "Bank");

    const other = await context.newPage();

    await other.goto("/");
    await other.getByRole("alertdialog", { name: /is open in another window/ }).getByRole("button", { name: "New project" }).click();
    await addTextDraw(other);
    await renameDocument(other, "Menu");
    await followGold(other);
    await waitUntilSaved(other);

    const steps = await readSteps(other);

    await changeGold(page, 0xFF0000FF);
    expect(await readColors(page)).toEqual([RED]);
    await expect.poll(async () => readColors(other)).toEqual([RED]);
    expect(await readSteps(other)).toBe(steps + 1);
    await tab(page, "Shop").click();
    expect(await readColors(page)).toEqual([RED]);
    await tab(page, "Bank").click();

    await page.keyboard.press("ControlOrMeta+z");
    expect(await readColors(page)).toEqual([GOLD]);
    await expect.poll(async () => readColors(other)).toEqual([GOLD]);
    expect(await readSteps(other)).toBe(steps);
    await tab(page, "Shop").click();
    expect(await readColors(page)).toEqual([GOLD]);
    await tab(page, "Bank").click();

    await page.keyboard.press("ControlOrMeta+Shift+z");
    await expect.poll(async () => readColors(other)).toEqual([RED]);

    // What came from the other window is taken back in this one alone.
    await other.getByRole("application", { name: "Canvas" }).focus();
    await other.keyboard.press("ControlOrMeta+z");
    expect(await readColors(other)).toEqual([GOLD]);
    expect(await readColors(page)).toEqual([RED]);

    // It is all there again once the windows are opened anew.
    await waitUntilSaved(page);
    await waitUntilSaved(other);
    await page.reload();
    await other.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(other.getByRole("img", { name: "Game screen" })).toBeVisible();
    expect([await readColors(page), await readColors(other)]).toEqual([[RED], [GOLD]]);
  });

  test("have a color change in a tab that was not gone to since the editor was opened anew", async ({ page }) => {
    await openBeside(page, "Bank");
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await changeGold(page, 0xFF0000FF);
    await tab(page, "Shop").click();
    await expect(tab(page, "Shop")).toHaveAttribute("aria-selected", "true");
    await expect.poll(async () => readColors(page)).toEqual([RED]);

    // It is a step of its own there, and is kept.
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readColors(page)).toEqual([GOLD]);
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    expect(await readColors(page)).toEqual([RED]);
  });

  test("leave a project alone that was closed as a color was changed", async ({ page }) => {
    await openBeside(page, "Bank");
    await tab(page, "Shop").click();
    await pickFromMenu(page, /^Close project/);
    await expect(tab(page, "Shop")).toHaveCount(0);
    await changeGold(page, 0xFF0000FF);
    await waitUntilSaved(page);
    await openRecent(page, "Shop");
    await expect(tab(page, "Shop")).toHaveAttribute("aria-selected", "true");
    expect(await readColors(page)).toEqual([GOLD]);
  });

  test("have the text beside the canvas say the color they come to, and go on being followed as something else is typed", async ({ page }) => {
    const content = await openText(page);

    await changeGold(page, 0xFF0000FF);
    await expect.poll(async () => readText(page)).toContain("#FF0000");
    await content.locator(".cm-line").filter({ hasText: "text:" }).click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("outline: 1;");
    await expect.poll(async () => readText(page)).toContain("outline: 1;");
    expect(await readColors(page)).toEqual([RED]);
  });
});

test.describe("the color of a palette", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await keepShop(page);
    await setTextDraws(page, [
      { name: "title", text: "MMMM", font: EFont.PRICEDOWN, position: { x: 120, y: 120 }, letterSize: { x: 1.5, y: 6 }, shadow: 0 },
      { name: "back", text: "_", useBox: true, boxColor: 0x10141FE0, position: { x: 100, y: 220 }, letterSize: { x: 0, y: 10 }, textSize: { x: 300, y: 0 } },
      { name: "icon", font: EFont.SPRITE, text: "LD_SPAC:white", position: { x: 400, y: 200 }, textSize: { x: 60, y: 60 } },
    ]);
  });

  test("is followed once it is picked, shows by its name and a round swatch, and is let go of with the color kept, a step each", async ({ page }) => {
    await layer(page, "title").click();

    const steps = await readSteps(page);

    await swatch(page).click();
    await expect(picker(page).getByText("Not from a palette")).toBeVisible();
    await picker(page).getByRole("button", { name: "gold, 0xF2C14EFF" }).click();
    await expect(property(page, "Color")).toHaveValue("gold");
    await expect(picker(page).getByRole("button", { name: "gold, 0xF2C14EFF" })).toHaveAttribute("aria-pressed", "true");
    await expect(swatch(page)).toHaveCSS("border-radius", /^(?!6px)/);
    expect((await readTextDraw(page, "title")).named).toEqual({ color: { palette: "shop", color: "gold" } });

    await picker(page).getByRole("button", { name: "Let go of gold, and keep the color" }).click();
    await expect(property(page, "Color")).toHaveValue("0xF2C14EFF");
    await expect(picker(page).getByText("Not from a palette")).toBeVisible();
    expect(await readSteps(page)).toBe(steps + 2);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled();
    await page.getByRole("button", { name: "Undo" }).hover();
    await expect(page.locator("[data-slot=tooltip-content]")).toContainText("Undo Let go of gold");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(property(page, "Color")).toHaveValue("gold");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(property(page, "Color")).toHaveValue("0xE1E1E1FF");
  });

  test("goes on being followed as its alpha is dragged, and is free with the first pixel of another hue, while nothing in the picker moves", async ({ page }) => {
    await layer(page, "title").click();
    await swatch(page).click();
    await picker(page).getByRole("button", { name: /^gold/ }).click();

    const [alpha, hue] = [(await picker(page).getByRole("slider", { name: "Alpha" }).boundingBox())!, (await picker(page).getByRole("slider", { name: "Hue" }).boundingBox())!];

    await page.mouse.move(alpha.x + alpha.width / 4, alpha.y + 8);
    await page.mouse.down();
    await page.mouse.move(alpha.x + alpha.width / 2, alpha.y + 8, { steps: 4 });
    await expect(property(page, "Color")).toHaveValue("gold 50%");
    await page.mouse.up();
    await page.mouse.move(alpha.x + alpha.width / 2, alpha.y + 8);
    await page.mouse.down();
    await page.mouse.move(alpha.x + alpha.width + 20, alpha.y + 8, { steps: 4 });
    await page.mouse.up();
    expect((await readTextDraw(page, "title")).named).toEqual({ color: { palette: "shop", color: "gold" } });

    await page.mouse.move(hue.x + hue.width / 2, hue.y + 8);
    await page.mouse.down();
    await page.mouse.move(hue.x + hue.width / 2 + 30, hue.y + 8, { steps: 4 });
    await expect(property(page, "Color")).toHaveValue(/^0x/);
    await page.mouse.up();
    expect((await readTextDraw(page, "title")).named).toBeUndefined();
    expect(await picker(page).getByRole("slider", { name: "Hue" }).boundingBox()).toEqual(hue);
  });

  test("is picked from the keyboard alone: one stop for a palette, the arrow keys in it, and Escape gives the keys back", async ({ page }) => {
    await page.evaluate("window.__SATD__.document.getState().select(['title'])");
    await swatch(page).focus();
    await page.keyboard.press("Enter");
    await expect(picker(page).getByRole("slider", { name: "Saturation and brightness" })).toBeFocused();

    for (let stop = 0; stop < 4; stop++) {
      await page.keyboard.press("Tab");
    }

    await expect(picker(page).getByRole("button", { name: /^gold/ })).toBeFocused();
    await page.keyboard.press("End");
    await expect(picker(page).getByRole("button", { name: /^ink/ })).toBeFocused();
    await page.keyboard.press("Space");
    await expect(property(page, "Color")).toHaveValue("ink");
    await page.keyboard.press("Tab");
    await expect(picker(page).getByRole("button", { name: /^Text color of a new TextDraw/ })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(picker(page).getByRole("button", { name: /^ink/ })).toBeFocused();

    // The first closes the tooltip that says which color has the keys, as everywhere.
    await expect(page.locator("[data-slot=tooltip-content]")).toHaveText("ink, 0x10141FFF");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(swatch(page)).toBeFocused();
    await expect(picker(page)).toHaveCount(0);
  });

  test("is typed by its name, for one, for several that differ, and for the texts among pictures, and is told apart from what is none", async ({ page }) => {
    await layer(page, "title").click();
    await property(page, "Color").fill("$ink 50%");
    await page.keyboard.press("Enter");
    await expect(property(page, "Color")).toHaveValue("ink 50%");
    expect((await readTextDraw(page, "title")).color).toBe(0x10141F80);

    await property(page, "Color").fill("silver");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("alert")).toHaveText("That is no color and no name in a palette. Write one as 0xRRGGBBAA or #RRGGBB.");
    await page.keyboard.press("Escape");
    await expect(property(page, "Color")).toHaveValue("ink 50%");

    await page.evaluate("window.__SATD__.document.getState().select(['title', 'back', 'icon'])");
    await expect(property(page, "Color")).toHaveAttribute("placeholder", "Mixed");
    await property(page, "Color").fill("GOLD");
    await page.keyboard.press("Enter");
    await expect(property(page, "Color")).toHaveValue("gold");
    expect((await readTextDraws(page)).map(({ named }) => named ?? null)).toEqual([{ color: { palette: "shop", color: "gold" } }, { color: { palette: "shop", color: "gold" } }, null]);
  });

  test("is taken from the canvas with what it follows, and its name is under the magnifier", async ({ page }) => {
    await page.evaluate(`window.__SATD__.document.getState().change("Follow", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === "back" ? { ...textdraw, named: { boxColor: { palette: "shop", color: "ink", alpha: 0xE0 } } } : textdraw) }))`);
    await layer(page, "title").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("i");

    const { x, y } = await canvasToWindow(page, { x: 200, y: 280 });

    await page.mouse.move(x, y);
    await expect(page.locator("[data-slot=color-lens]")).toContainText("ink0x10141FE0Box of back");
    await expect(page.locator("[data-slot=announcer]")).toContainText("ink, 0x10141FE0, box of back");
    await page.mouse.click(x, y);
    await expect(property(page, "Color")).toHaveValue("ink 88%");
  });
});
