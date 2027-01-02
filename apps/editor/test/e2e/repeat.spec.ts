import type { Locator, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { openPawn, openText, readPawn, readText } from "./helpers/code.helper.ts";
import { canvasToWindow, readSteps, readTextDraws, tool } from "./helpers/document.helper.ts";
import { groupRow, readNest, readUnits, setNest } from "./helpers/group.helper.ts";
import { command, openMenu } from "./helpers/menu.helper.ts";
import { onTab, openEditor, pickFromMenu, tab } from "./helpers/project.helper.ts";
import { beginProject } from "./helpers/start.helper.ts";
import { readCamera } from "./helpers/stores.helper.ts";
import { clickCanvas, dragCanvas, readPlaces, showUnits } from "./helpers/tool.helper.ts";



/**
 * @description
 * Find what asks for the numbers of a grid
 *
 * @param page - The page the editor is on
 * @returns The popover
 */
function popover(page: Page): Locator {
  return page.getByRole("dialog", { name: "Repeat in a grid" });
}

/**
 * @description
 * Find the field of one of its numbers
 *
 * @param page - The page the editor is on
 * @param name - What it is called
 * @returns The field
 */
function number(page: Page, name: "Columns" | "Gap, across" | "Gap, down" | "Rows"): Locator {
  return popover(page).getByRole("spinbutton", { name, exact: true });
}

/**
 * @description
 * Select things by their names: TextDraws, and groups as one
 *
 * @param page - The page the editor is on
 * @param names - The names of the TextDraws, those in the groups among them
 * @param groups - The names of the groups
 * @returns A promise that settles once they are
 */
async function select(page: Page, names: ReadonlyArray<string>, groups: ReadonlyArray<string> = []): Promise<void> {
  await page.evaluate(`window.__SATD__.document.getState().select(${JSON.stringify(names)}, ${JSON.stringify(groups)})`);
}

/**
 * @description
 * Repeat what is selected with the shortcut, and ask for a grid of some numbers
 *
 * @param page - The page the editor is on
 * @param columns - How many columns
 * @param rows - How many rows
 * @returns A promise that settles once the popover has them
 */
async function askGrid(page: Page, columns: number, rows: number): Promise<void> {
  await page.getByRole("application", { name: "Canvas" }).focus();
  await page.keyboard.press("ControlOrMeta+Shift+d");
  await expect(number(page, "Columns")).toBeFocused();
  await page.keyboard.type(String(columns));
  await page.keyboard.press("Tab");
  await expect(number(page, "Rows")).toBeFocused();
  await page.keyboard.type(String(rows));
  await page.keyboard.press("Enter");
}

test.describe("repeating in a grid", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await setNest(page, "under", { slot: ["back", "icon"] }, "over");
    await showUnits(page);
  });

  test("shows the copies with each number as it is asked for, row after row beside what is repeated, and keeps them as one step with Enter", async ({ page }) => {
    await select(page, ["back", "icon"], ["slot"]);

    const steps = await readSteps(page);

    await page.keyboard.press("ControlOrMeta+Shift+d");
    await expect(number(page, "Columns")).toBeFocused();
    await expect(number(page, "Columns")).toHaveValue("4");
    await expect(number(page, "Rows")).toHaveValue("3");
    await expect(popover(page).getByRole("status")).toHaveText("12 in all, 24 TextDraws");
    await expect.poll(async () => (await readTextDraws(page)).length).toBe(26);

    await page.keyboard.type("2");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown");
    await number(page, "Gap, across").fill("10");
    await page.keyboard.press("Tab");
    await page.keyboard.type("-5,5");
    await page.keyboard.press("Enter");
    await expect(popover(page).getByRole("status")).toHaveText("4 in all, 8 TextDraws");
    await expect.poll(async () => readPlaces(page)).toEqual([
      "under 20 200",
      ...["back 80 200", "icon 140 200", "back2 190 200", "icon2 250 200"],
      ...["back3 80 234.5", "icon3 140 234.5", "back4 190 234.5", "icon4 250 234.5"],
      "over 200 200",
    ]);
    expect(await readNest(page)).toEqual(["under", "slot/back", "slot/icon", "slot 2/back2", "slot 2/icon2", "slot 3/back3", "slot 3/icon3", "slot 4/back4", "slot 4/icon4", "over"]);
    await expect(groupRow(page, "slot 4")).toBeVisible();

    await page.keyboard.press("Enter");
    await expect(popover(page)).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    expect(await readUnits(page)).toEqual(["[slot]", "[slot 2]", "[slot 3]", "[slot 4]"]);
    expect(await readSteps(page)).toBe(steps + 1);

    await page.keyboard.press("ControlOrMeta+z");
    expect(await readPlaces(page)).toHaveLength(4);
    expect(await readUnits(page)).toEqual(["[slot]"]);
    await page.keyboard.press("ControlOrMeta+Shift+z");
    expect(await readPlaces(page)).toHaveLength(10);

    await page.keyboard.press("ControlOrMeta+z");
    await page.keyboard.press("ControlOrMeta+Shift+d");
    await expect(number(page, "Columns")).toHaveValue("2");
    await expect(number(page, "Gap, down")).toHaveValue("-5.5");
  });

  test("has each number selected once it is set or stepped, so that the next one typed takes its place", async ({ page }) => {
    await select(page, ["over"]);
    await askGrid(page, 0, 2);
    await expect(number(page, "Columns")).toHaveValue("1");
    await number(page, "Columns").focus();
    await page.keyboard.type("0");
    await page.keyboard.press("Enter");
    await expect(number(page, "Columns")).toHaveValue("1");
    await page.keyboard.type("3");
    await page.keyboard.press("ArrowUp");
    await expect(number(page, "Columns")).toHaveValue("4");
    await page.keyboard.type("2");
    await page.keyboard.press("Enter");
    await expect(popover(page).getByRole("status")).toHaveText("4 in all, 4 TextDraws");
  });

  test("gives it up with Escape and with Cancel, once what is typed is given up, and leaves no step", async ({ page }) => {
    await select(page, ["over"]);

    const [steps, places] = [await readSteps(page), await readPlaces(page)];

    await askGrid(page, 3, 3);
    await expect.poll(async () => (await readTextDraws(page)).length).toBe(12);
    await page.keyboard.type("7");
    await page.keyboard.press("Escape");
    await expect(number(page, "Rows")).toHaveValue("3");
    // It is selected whole again: the next digit is all there is.
    await page.keyboard.type("6");
    await expect(number(page, "Rows")).toHaveValue("6");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(popover(page)).toHaveCount(0);
    expect([await readSteps(page), await readPlaces(page), await readUnits(page)]).toEqual([steps, places, ["over"]]);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

    await page.keyboard.press("ControlOrMeta+Shift+d");
    await popover(page).getByRole("button", { name: "Cancel" }).click();
    await expect(popover(page)).toHaveCount(0);
    expect([await readSteps(page), await readPlaces(page)]).toEqual([steps, places]);
  });

  test("keeps it with one press of Repeat, where that had nothing to do before the number that is still being typed", async ({ page }) => {
    await select(page, ["over"]);
    await askGrid(page, 1, 1);

    const repeat = popover(page).getByRole("button", { name: "Repeat", exact: true });

    await expect(repeat).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.type("4");
    await repeat.hover();
    await page.mouse.down();
    await page.mouse.up();
    await expect(popover(page)).toHaveCount(0);
    expect(await readTextDraws(page)).toHaveLength(7);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });

  test("keeps it with a press anywhere else, with a number that was still being typed, and has that press do what it does", async ({ page }) => {
    await select(page, ["over"]);

    const steps = await readSteps(page);

    await page.keyboard.press("ControlOrMeta+Shift+d");
    await expect(number(page, "Columns")).toBeFocused();
    await page.keyboard.type("2");
    await number(page, "Rows").fill("2");
    // One of the copies is taken hold of at once: over is at 200, and the next to it at 248.
    await dragCanvas(page, { x: 268, y: 220 }, { x: 268, y: 320 });
    await expect(popover(page)).toHaveCount(0);
    expect(await readSteps(page)).toBe(steps + 2);
    expect((await readPlaces(page)).slice(3)).toEqual(["over 200 300", "over2 248 300", "over3 200 348", "over4 248 348"]);

    await page.keyboard.press("ControlOrMeta+z");
    expect((await readPlaces(page)).slice(3)).toEqual(["over 200 200", "over2 248 200", "over3 200 248", "over4 248 248"]);
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readPlaces(page)).toHaveLength(4);

    await askGrid(page, 2, 1);
    await page.getByRole("banner").getByRole("button", { name: "Edit", exact: true }).click();
    await expect(popover(page)).toHaveCount(0);
    await expect(page.getByRole("menuitem", { name: /^Cut/ })).toBeVisible();
    await page.keyboard.press("Escape");
    expect(await readPlaces(page)).toHaveLength(5);
  });

  test("stays open while the view is moved, by the wheel, the middle button and the hand, and is kept from the canvas then", async ({ page }) => {
    await select(page, ["over"]);
    await pickFromMenu(page, /^Repeat in a grid/, "Edit");
    await expect(number(page, "Columns")).toBeFocused();

    const camera = await readCamera(page);
    const middle = await canvasToWindow(page, { x: 320, y: 300 });

    await page.mouse.move(middle.x, middle.y);
    await page.mouse.wheel(0, 100);
    await expect.poll(async () => (await readCamera(page)).y).not.toBe(camera.y);
    await page.mouse.down({ button: "middle" });
    await page.mouse.move(middle.x + 60, middle.y, { steps: 3 });
    await page.mouse.up({ button: "middle" });
    await expect.poll(async () => (await readCamera(page)).x).not.toBe(camera.x);
    await expect(popover(page)).toBeVisible();
    await page.evaluate("window.__SATD__.view.getState().toggleHand()");
    await page.mouse.move(middle.x, middle.y);
    await page.mouse.down();
    await page.mouse.move(middle.x - 40, middle.y - 30, { steps: 3 });
    await page.mouse.up();
    await expect(popover(page)).toBeVisible();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("Enter");
    await expect(popover(page)).toHaveCount(0);
    expect(await readUnits(page)).toHaveLength(12);
  });

  test("is found in the command menu and in the menus of the canvas and of the layers, and is kept as the command menu opens over it", async ({ page }) => {
    await select(page, ["over"]);
    await command(page, "inventory", /Repeat in a grid/);
    await expect(number(page, "Columns")).toBeFocused();
    await expect(popover(page).getByRole("status")).toHaveText("12 in all, 12 TextDraws");

    await openMenu(page);
    await expect(popover(page)).toHaveCount(0);
    await page.keyboard.press("Escape");
    expect(await readPlaces(page)).toHaveLength(15);
    await page.keyboard.press("ControlOrMeta+z");

    await clickCanvas(page, { x: 220, y: 220 });

    const place = await canvasToWindow(page, { x: 220, y: 220 });

    await page.mouse.click(place.x, place.y, { button: "right" });
    await page.getByRole("menuitem", { name: "Repeat in a grid" }).click();
    await expect(number(page, "Columns")).toBeFocused();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(popover(page)).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByRole("option", { name: /over/ }).or(page.getByRole("treeitem", { name: /over/ })).first().click({ button: "right" });
    await page.getByRole("menuitem", { name: "Repeat in a grid" }).click();
    await expect(number(page, "Columns")).toBeFocused();
    await page.keyboard.press("Escape");
    expect(await readPlaces(page)).toHaveLength(4);
  });

  test("begins with the button beside Duplicate, which keeps the grid that is open and begins no other", async ({ page }) => {
    const button = page.locator("[data-slot=selection-head]").getByRole("button", { name: "Repeat in a grid" });

    await select(page, ["under"]);

    const steps = await readSteps(page);

    await button.dblclick();
    await expect(number(page, "Columns")).toBeFocused();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.type("3");
    await button.click();

    await expect(popover(page)).toBeHidden();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect.poll(async () => (await readTextDraws(page)).length).toBe(4 + 8);
    expect(await readSteps(page)).toBe(steps + 1);
  });

  test("is gone through with the Tab key, is kept as that leaves it, and as the preview opens over it", async ({ page }) => {
    await select(page, ["over"]);
    await askGrid(page, 2, 1);

    for (const name of ["Gap, across", "Gap, down"] as const) {
      await page.keyboard.press("Tab");
      await expect(number(page, name)).toBeFocused();
    }

    await page.keyboard.press("Tab");
    await expect(popover(page).getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(popover(page).getByRole("button", { name: "Repeat" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(popover(page)).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    expect(await readPlaces(page)).toHaveLength(5);
    await page.keyboard.press("ControlOrMeta+z");

    await page.keyboard.press("ControlOrMeta+Shift+d");
    await expect(number(page, "Columns")).toBeFocused();
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByRole("dialog", { name: "Preview" })).toBeVisible();
    await expect(popover(page)).toHaveCount(0);
    await page.keyboard.press("Escape");
    expect(await readPlaces(page)).toHaveLength(5);
  });

  test("goes no further than a server holds, says so, and has the canvas stay at the last one it does", async ({ page }) => {
    await select(page, ["back", "icon"], ["slot"]);
    await askGrid(page, 3, 2);
    await expect.poll(async () => (await readTextDraws(page)).length).toBe(14);
    await number(page, "Columns").fill("600");
    await page.keyboard.press("Enter");
    await expect(popover(page).getByRole("status")).toHaveText("That makes 2402 global TextDraws. A server holds 2048.");
    await expect(popover(page).getByRole("button", { name: "Repeat" })).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Enter");
    await expect(popover(page)).toBeVisible();
    expect(await readTextDraws(page)).toHaveLength(14);

    // As many as there can be: 1023 slots of two, with the two that are beside them.
    await number(page, "Rows").fill("1");
    await number(page, "Columns").fill("1023");
    await page.keyboard.press("Enter");
    await expect(popover(page).getByRole("status")).toHaveText("1023 in all, 2046 TextDraws");
    await popover(page).getByRole("button", { name: "Repeat" }).click();
    await expect(popover(page)).toHaveCount(0);
    expect(await readTextDraws(page)).toHaveLength(2048);
    await page.keyboard.press("ControlOrMeta+z");
    expect(await readTextDraws(page)).toHaveLength(4);
  });

  test("has the text and the code beside the canvas say what is kept, and is kept as another tab is gone to", async ({ page }) => {
    await openText(page);
    await select(page, ["over"]);
    await askGrid(page, 2, 1);
    await popover(page).getByRole("button", { name: "Repeat" }).click();
    await expect.poll(async () => readText(page)).toContain("over2");
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(async () => readText(page)).not.toContain("over2");

    await openPawn(page);
    await select(page, ["over"]);
    await askGrid(page, 2, 1);
    await expect.poll(async () => readPawn(page)).toContain("over2");
    await page.keyboard.press("Escape");
    await expect.poll(async () => readPawn(page)).not.toContain("over2");

    const name = (await onTab(page).textContent())!.trim();

    await beginProject(page);
    await tab(page, name).click();
    await select(page, ["over"]);
    await askGrid(page, 3, 1);
    await page.getByRole("tab").last().click();
    await expect(popover(page)).toHaveCount(0);
    await tab(page, name).click();
    expect(await readPlaces(page)).toHaveLength(6);
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");
  });
});
