import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { canvasToWindow, readSteps, tool } from "./helpers/document.helper.ts";
import { readNest, readUnits, setNest } from "./helpers/group.helper.ts";
import { menuField, menuRow, openMenu } from "./helpers/menu.helper.ts";
import { readFrame, readPieces } from "./helpers/piece.helper.ts";
import { editOriginal, makePrefab, prefabPicker } from "./helpers/prefab.helper.ts";
import { openEditor } from "./helpers/project.helper.ts";
import { clickCanvas, dragCanvas, showUnits } from "./helpers/tool.helper.ts";



/**
 * @description
 * What the picker has that comes ready-made, each as it is told
 */
const READY = ["Rounded rectangle 6 TextDraws", "Rounded button 7 TextDraws", "Frame 4 TextDraws", "Gradient 12 TextDraws", "Progress bar 2 TextDraws", "Radial progress 26 TextDraws", "Window 9 TextDraws"];

/**
 * @description
 * Give the canvas the keys and press one
 *
 * @param page - The page the editor is on
 * @param key - The key
 * @returns A promise that settles once it is pressed
 */
async function pressOnCanvas(page: Page, key: string): Promise<void> {
  await page.getByRole("application", { name: "Canvas" }).focus();
  await page.keyboard.press(key);
}

/**
 * @description
 * Pick something of the picker by its name with the keys, which has the tool put it from then on
 *
 * @param page - The page the editor is on
 * @param name - What it is called
 * @returns A promise that settles once the canvas has the keys
 */
async function pick(page: Page, name: string): Promise<void> {
  await tool(page, "Prefab").click();
  await expect(page.getByRole("searchbox", { name: "Search prefabs" })).toBeFocused();
  await page.keyboard.type(name);
  await page.keyboard.press("Enter");
  await expect(prefabPicker(page)).toBeHidden();
  await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
}

test.describe("what comes ready-made", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await setNest(page, "A", { Card: ["B", "C"] });
    await showUnits(page);
  });

  test("is picked beside the toolbox and drawn like a box, as one step, and selected as one", async ({ page }) => {
    // There is nothing to put yet, so the key opens what picks it.
    await pressOnCanvas(page, "p");
    await expect(prefabPicker(page).locator("[data-slot=put-tile]")).toHaveCount(7);
    expect(await prefabPicker(page).locator("[data-slot=put-tile]").evaluateAll(tiles => tiles.map(tile => tile.getAttribute("aria-label")))).toEqual(READY);
    await expect(prefabPicker(page)).toContainText("7 ready-made");

    await page.keyboard.type("button");
    await expect(prefabPicker(page)).toContainText("1 found");
    await prefabPicker(page).getByRole("button", { name: "Rounded button 7 TextDraws" }).click();
    await expect(prefabPicker(page)).toBeHidden();
    await expect(page.locator("[data-slot=tool-status]")).toContainText("Drag to draw a rounded button.");
    await expect(page.locator("[data-slot=tool-status]")).toContainText("Click for the usual size, Enter for the middle, P to pick another.");

    const before = await readSteps(page);

    await dragCanvas(page, { x: 300, y: 300 }, { x: 420, y: 330 });
    expect(await readUnits(page)).toEqual(["[Rounded button]"]);
    expect(await readFrame(page, "Rounded button")).toEqual([300, 300, 120, 30]);
    expect(await readSteps(page)).toBe(before + 1);
    await expect(page.locator("[data-slot=tool-status]")).toBeHidden();

    await pressOnCanvas(page, "ControlOrMeta+z");
    expect(await readPieces(page)).toEqual([]);

    // It is what the tool puts from then on, and a click puts one of the usual size.
    await page.keyboard.press("p");
    await clickCanvas(page, { x: 100, y: 330 });
    expect(await readFrame(page, "Rounded button")).toEqual([100, 330, 80, 24]);
  });

  test("is gone through with the arrow keys together with the prefabs, and put in the middle with Enter", async ({ page }) => {
    await makePrefab(page, "Card");
    await tool(page, "Prefab").click();
    await expect(prefabPicker(page)).toContainText("7 ready-made, 1 of your own");
    await expect(page.getByRole("searchbox", { name: "Search prefabs" })).toBeFocused();

    // The prefab that was made is what is picked, and stands under the window, which is in a row of its own.
    await page.keyboard.press("ArrowDown");
    await expect(prefabPicker(page).getByRole("button", { name: "Card 2 TextDraws" })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(prefabPicker(page).getByRole("button", { name: "Window 9 TextDraws" })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowRight");
    await expect(prefabPicker(page).getByRole("button", { name: "Progress bar 2 TextDraws" })).toBeFocused();
    await page.keyboard.press("Home");
    await expect(prefabPicker(page).getByRole("button", { name: "Rounded rectangle 6 TextDraws" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(prefabPicker(page)).toBeHidden();
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await page.keyboard.press("Enter");

    expect(await readUnits(page)).toEqual(["[Rounded rectangle]"]);
    await expect(page.locator("[data-slot=tool-status]")).toBeHidden();
  });

  test("goes into the group that was gone into, and into the original of a prefab", async ({ page }) => {
    const inside = await canvasToWindow(page, { x: 100, y: 220 });

    await page.mouse.dblclick(inside.x, inside.y);
    expect(await readUnits(page)).toEqual(["B"]);
    await pick(page, "frame");
    await dragCanvas(page, { x: 70, y: 190 }, { x: 210, y: 250 });
    expect((await readNest(page)).filter(path => path.startsWith("Card/Frame/"))).toHaveLength(4);

    await page.keyboard.press("ControlOrMeta+z");
    await pressOnCanvas(page, "Escape");
    await makePrefab(page, "Card");
    await editOriginal(page, "Card");
    await pick(page, "progress bar");
    await page.keyboard.press("Enter");
    expect(await readNest(page)).toEqual(["B", "C", "Progress bar/bar_back", "Progress bar/bar_fill"]);
  });

  test("is dragged out of the picker, and put from the menu of the canvas and from the command menu", async ({ page }) => {
    await tool(page, "Prefab").click();

    const box = (await prefabPicker(page).getByRole("button", { name: "Gradient 12 TextDraws" }).boundingBox())!;
    const end = await canvasToWindow(page, { x: 400, y: 60 });

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 8 });
    await expect(page.locator("[data-slot=tool-ghost]")).toHaveText("Gradient");
    await page.mouse.up();
    expect(await readFrame(page, "Gradient")).toEqual([400, 60, 120, 80]);

    await pressOnCanvas(page, "Escape");

    const place = await canvasToWindow(page, { x: 200, y: 400 });

    await page.mouse.click(place.x, place.y, { button: "right" });
    await page.getByRole("menuitem", { name: "New" }).hover();
    await page.getByRole("menuitem", { name: "Prefab" }).hover();
    await page.getByRole("menuitem", { name: "Progress bar" }).click();
    // The middle of it is where the menu was opened.
    expect(await readFrame(page, "Progress bar")).toEqual([140, 395, 120, 10]);

    await openMenu(page);
    await menuField(page).fill("dialog");
    await menuRow(page, /^Window,/).first().click();
    expect((await readPieces(page)).map(({ kind }) => kind)).toEqual(["gradient", "bar", "window"]);
  });
});
