import { expect, test } from "@playwright/test";
import { EFont } from "@satd/model";

import { canvasToWindow, layer, property, putInMiddle, readSelection, readSteps, setTextDraws } from "./helpers/document.helper.ts";
import { closeSettings, openSettings, recordShortcut } from "./helpers/project.helper.ts";
import { clickCanvas, readPlaces, readTextDraw } from "./helpers/tool.helper.ts";



/**
 * @description
 * A sprite 40 units wide and as high, at a place of the canvas
 *
 * @param name - Its name
 * @param x - Its position across the canvas, in canvas units
 * @param y - Its position down the canvas, in canvas units
 * @returns What tells it from a new TextDraw
 */
function sprite(name: string, x: number, y: number): Parameters<typeof setTextDraws>[1][number] {
  return { name, text: "hud:radardisc", font: EFont.SPRITE, position: { x, y }, textSize: { x: 40, y: 40 } };
}

test.describe("arranging", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
    await setTextDraws(page, [sprite("A", 100, 100), sprite("B", 200, 150), sprite("C", 400, 230)]);
  });

  test("aligns and spreads what is selected from the properties, to each other or to the screen", async ({ page }) => {
    const bar = page.getByRole("region", { name: "Arrange" });

    await clickCanvas(page, { x: 120, y: 120 });
    await expect(bar).toBeHidden();

    await page.keyboard.press("ControlOrMeta+a");
    await bar.getByRole("button", { name: "Align bottom" }).click();

    expect(await readPlaces(page)).toEqual(["A 100 230", "B 200 230", "C 400 230"]);

    await bar.getByRole("button", { name: "Distribute horizontally" }).click();

    expect(await readPlaces(page)).toEqual(["A 100 230", "B 250 230", "C 400 230"]);

    await bar.getByRole("combobox", { name: "Align and space out" }).click();
    await page.getByRole("option", { name: "to the screen" }).click();
    await expect(bar.getByRole("combobox", { name: "Align and space out" })).toHaveText("to the screen");
    await bar.getByRole("button", { name: "Align top" }).click();
    await bar.getByRole("button", { name: "Distribute horizontally" }).click();

    expect(await readPlaces(page)).toEqual(["A 0 0", "B 300 0", "C 600 0"]);
  });

  test("aligns, orders and flips with the shortcuts, each as one step", async ({ page }) => {
    await page.keyboard.press("ControlOrMeta+a");

    const steps = await readSteps(page);

    await page.keyboard.press("Alt+a");

    expect(await readPlaces(page)).toEqual(["A 100 100", "B 100 150", "C 100 230"]);
    expect(await readSteps(page)).toBe(steps + 1);

    await clickCanvas(page, { x: 120, y: 120 });
    await page.keyboard.press("ControlOrMeta+]");

    expect(await readPlaces(page)).toEqual(["B 100 150", "A 100 100", "C 100 230"]);

    await page.keyboard.press("]");

    expect(await readPlaces(page)).toEqual(["B 100 150", "C 100 230", "A 100 100"]);

    await page.keyboard.press("ControlOrMeta+[");

    expect(await readPlaces(page)).toEqual(["B 100 150", "A 100 100", "C 100 230"]);

    await page.keyboard.press("Shift+h");

    const flipped = await readTextDraw(page, "A");

    expect(flipped.position).toEqual({ x: 140, y: 100 });
    expect(flipped.textSize).toEqual({ x: -40, y: 40 });
  });

  test("runs a command with the shortcut the user gives it", async ({ page }) => {
    await openSettings(page, "Shortcuts");
    await recordShortcut(page, "Add a shortcut to Align right", "F7");
    await closeSettings(page);
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("F7");

    expect(await readPlaces(page)).toEqual(["A 400 100", "B 400 150", "C 400 230"]);
  });

  test("offers it all with a right click, on the canvas for what is under it and in the layers", async ({ page }) => {
    const { x, y } = await canvasToWindow(page, { x: 220, y: 170 });

    await page.mouse.click(x, y, { button: "right" });

    expect(await readSelection(page)).toEqual(["B"]);

    await page.getByRole("menuitem", { name: "Align" }).click();
    await page.getByRole("menuitem", { name: /^Align center/ }).click();

    // One alone is aligned to the screen, which has nothing else to align it to.
    expect((await readTextDraw(page, "B")).position).toEqual({ x: 300, y: 150 });

    await layer(page, "A").click({ button: "right" });
    await page.getByRole("menuitem", { name: /^Duplicate/ }).click();

    expect(await readPlaces(page)).toEqual(["A 100 100", "A2 108 108", "B 300 150", "C 400 230"]);

    await layer(page, "A").click({ button: "right" });
    await page.getByRole("menuitem", { name: /^Duplicate/ }).click();

    expect(await readPlaces(page)).toContain("A3 116 116");
  });

  test("opens the menu of the canvas from the keyboard for what is selected, and leaves the focus to the field it opens", async ({ page }) => {
    await setTextDraws(page, [sprite("A", 100, 100), { name: "Title", text: "Hello", position: { x: 300, y: 300 } }]);
    await layer(page, "Title").click();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("Shift+F10");

    await expect(page.getByRole("menuitem", { name: /^Edit text/ })).toBeVisible();
    expect(await readSelection(page)).toEqual(["Title"]);

    await page.getByRole("menuitem", { name: /^Edit text/ }).click();

    await expect(page.getByRole("menu")).toBeHidden();
    await expect(property(page, "Text")).toBeFocused();
  });

  test("adds a TextDraw where the canvas is right clicked, and in the middle of the view otherwise, never one on another", async ({ page }) => {
    const { x, y } = await canvasToWindow(page, { x: 520, y: 380 });

    await page.mouse.click(x, y, { button: "right" });

    expect(await readSelection(page)).toEqual([]);

    await page.getByRole("menuitem", { name: "New" }).click();
    await page.getByRole("menuitem", { name: /^Sprite/ }).click();

    const { position, textSize } = await readTextDraw(page, "TextDraw1");

    expect(Math.abs(position.x + textSize.x / 2 - 520)).toBeLessThanOrEqual(1);
    expect(Math.abs(position.y + textSize.y / 2 - 380)).toBeLessThanOrEqual(1);

    for (let count = 0; count < 2; count++) {
      await page.keyboard.press("s");
      await putInMiddle(page);
    }

    const second = await readTextDraw(page, "TextDraw2");
    const third = await readTextDraw(page, "TextDraw3");

    expect(third.position).toEqual({ x: second.position.x + 8, y: second.position.y + 8 });
  });
});
