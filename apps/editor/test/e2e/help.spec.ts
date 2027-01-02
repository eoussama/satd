import type { Locator, Page } from "@playwright/test";
import type { IPoint } from "@satd/viewport";

import { expect, test } from "@playwright/test";

import { expectAccessible } from "./helpers/access.helper.ts";
import { openPawn } from "./helpers/code.helper.ts";
import { addTextDraw, canvasText, canvasToWindow, readTextDraws, setTextDraws, tool } from "./helpers/document.helper.ts";
import { readUnits } from "./helpers/group.helper.ts";
import { activeRow, command } from "./helpers/menu.helper.ts";
import { readPieces } from "./helpers/piece.helper.ts";
import { closeSettings, onTab, openEditor, pickFromMenu, saveStatus, tab, waitUntilSaved } from "./helpers/project.helper.ts";
import { beginEmpty, startPage } from "./helpers/start.helper.ts";
import { clickCanvas, dragCanvas } from "./helpers/tool.helper.ts";



/**
 * @description
 * Find the help
 *
 * @param page - The page the editor is on
 * @returns Its panel
 */
function help(page: Page): Locator {
  return page.getByRole("complementary", { name: "Help" });
}

/**
 * @description
 * Find the properties at the right
 *
 * @param page - The page the editor is on
 * @returns Their part of the panel
 */
function properties(page: Page): Locator {
  return page.getByRole("complementary", { name: "Properties" });
}

/**
 * @description
 * Open the help on something
 *
 * @param page - The page the editor is on
 * @param title - What that is called
 * @returns A promise that settles once it shows
 */
async function read(page: Page, title: string): Promise<void> {
  await page.getByRole("application", { name: "Canvas" }).focus();
  await page.keyboard.press("?");
  await help(page).getByRole("button", { name: title }).click();
  await expect(help(page).getByRole("heading", { level: 2 })).toHaveText(title);
}

/**
 * @description
 * Expect a tutorial to be at a step, and have it show where that is where it can
 *
 * @param page - The page the editor is on
 * @param title - What the step is called
 * @returns A promise that settles once it has
 */
async function at(page: Page, title: string): Promise<void> {
  await expect(help(page).getByRole("heading", { level: 3 })).toHaveText(title);
}

/**
 * @description
 * Have a step show where something is, which has to be there by then
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once a frame is around it
 */
async function show(page: Page): Promise<void> {
  await help(page).getByRole("button", { name: "Show me where" }).click();
  await expect(page.locator("[data-slot=help-frame]")).toBeVisible();
  await expect(page.locator("[data-slot=toast]").filter({ hasText: "It is not there yet" })).toHaveCount(0);
}

/**
 * @description
 * Go on to the next step
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the button was pressed
 */
async function next(page: Page): Promise<void> {
  await help(page).getByRole("button", { name: /^(?:Next|Done)$/ }).click();
}

/**
 * @description
 * Double click a place on the screen
 *
 * @param page - The page the editor is on
 * @param point - The place, in canvas units
 * @returns A promise that settles once it was clicked
 */
async function doubleClick(page: Page, point: IPoint): Promise<void> {
  const { x, y } = await canvasToWindow(page, point);

  await page.mouse.dblclick(x, y);
}

/**
 * @description
 * Double click the words of what was drawn last
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once they were clicked
 */
async function doubleClickWords(page: Page): Promise<void> {
  const { alignment, position } = (await readTextDraws(page)).findLast(({ font, text }) => font !== 4 && text !== "_")!;

  await doubleClick(page, { x: position.x + (alignment === 2 ? 0 : 6), y: position.y + 5 });
}

/**
 * @description
 * Type in the place of the words something on the canvas has, which a double click opened
 *
 * @param page - The page the editor is on
 * @param words - What to type
 * @returns A promise that settles once it was typed and left
 */
async function type(page: Page, words: string): Promise<void> {
  await expect(canvasText(page)).toBeVisible();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type(words);
  await page.keyboard.press("Escape");
}

/**
 * @description
 * Pick something for the prefab tool the way a tutorial says to
 *
 * @param page - The page the editor is on
 * @param name - What it is called
 * @returns A promise that settles once the tool has it
 */
async function takePiece(page: Page, name: string): Promise<void> {
  await tool(page, "Prefab").click();
  await page.locator("[data-slot=put-tile]").filter({ hasText: name }).first().click();
}

test.describe("the help", () => {
  test.beforeEach(async ({ page }) => openEditor(page));

  test("opens beside the toolbox with its key and its button, with the screen still whole, and stays open while somebody works and after a reload", async ({ page }) => {
    await page.keyboard.press("?");
    await expect(help(page).getByRole("searchbox", { name: "Search the help" })).toBeFocused();

    const button = page.getByRole("toolbar", { name: "Tools" }).getByRole("button", { name: "Help" });

    await expect(button).toHaveAttribute("aria-pressed", "true");

    // All of the screen is in view, and not under the panel.
    const screen = (await page.getByRole("application", { name: "Canvas" }).boundingBox())!;
    const edge = (await help(page).boundingBox())!;
    const left = await canvasToWindow(page, { x: 0, y: 0 });

    expect(screen.x).toBeGreaterThanOrEqual(edge.x + edge.width);
    await expect.poll(async () => (await canvasToWindow(page, { x: 0, y: 0 })).x).toBeGreaterThan(edge.x + edge.width);
    expect(left.y).toBeGreaterThan(0);

    await addTextDraw(page);
    await help(page).getByRole("button", { name: "Groups and layers" }).click();
    await waitUntilSaved(page);
    await page.reload();
    await expect(help(page).getByRole("heading", { level: 2 })).toHaveText("Groups and layers");
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");

    await button.click();
    await expect(help(page)).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });

  test("is found in the command menu, and is there on the start page", async ({ page }) => {
    await command(page, "folder refused", /^Why is my game folder refused/);
    await expect(help(page).getByRole("heading", { name: "Why is my game folder refused?" })).toBeVisible();
    await help(page).getByRole("button", { name: "Open Game files" }).click();
    await expect(page.getByRole("dialog", { name: "Settings" }).getByRole("heading", { level: 2, name: "Game files" })).toBeVisible();
    await closeSettings(page);

    await page.keyboard.press("ControlOrMeta+k");
    await page.keyboard.type("tutorial");
    await expect(activeRow(page)).toHaveAccessibleName(/^Help/);
    await page.keyboard.press("Escape");

    await help(page).getByRole("button", { name: "Close the help" }).click();
    await pickFromMenu(page, /^New project/);
    await startPage(page).getByRole("button", { name: "Help" }).click();
    await expect(help(page)).toBeVisible();
    await expect(startPage(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await beginEmptyBeside(page);
    await expect(help(page)).toBeVisible();
  });

  test("is as good without a mouse and for a screen reader, in both looks", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.keyboard.press("?");
    await expectAccessible(page, "the lists of the help");
    await page.keyboard.type("letters");
    await expect(help(page).getByRole("status")).toContainText("found");
    await expectAccessible(page, "what was found in the help");
    await page.keyboard.press("Escape");
    await help(page).getByRole("button", { name: "A speedometer that moves" }).press("Enter");
    await expect(help(page).getByRole("heading", { level: 2 })).toBeFocused();
    await expectAccessible(page, "a tutorial");
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.keyboard.press("Escape");
    await help(page).getByRole("button", { name: "Screens as text" }).press("Enter");
    await expectAccessible(page, "a guide in the light look");

    // F6 goes from the toolbox to it, and on to what is beside it.
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("Shift+F6");
    await page.keyboard.press("Shift+F6");
    await expect(help(page).locator(":focus")).toHaveCount(1);
  });

  for (const [width, height] of [[820, 600], [390, 844], [320, 256]] as const) {
    test(`lies over the canvas in a window of ${width} by ${height}, and fits it`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.getByRole("application", { name: "Canvas" }).focus();
      await page.keyboard.press("?");
      await expect(help(page)).toBeVisible();

      const box = (await help(page).boundingBox())!;

      expect(box.x).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      await help(page).getByRole("button", { name: "A speedometer that moves" }).click();
      await expect(help(page).getByRole("button", { name: "Next" })).toBeInViewport({ ratio: 1 });
      expect(await help(page).evaluate(panel => [...panel.querySelectorAll("*")].filter(one => one.scrollWidth > one.clientWidth + 1 && one.matches(":not(pre, .truncate, .overflow-y-auto)") && one.clientWidth > 0).length)).toBe(0);
    });
  }
});

/**
 * @description
 * Begin an empty project on the start page while the help is open beside it, which has the keys
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the canvas shows
 */
async function beginEmptyBeside(page: Page): Promise<void> {
  await startPage(page).getByRole("button", { name: /^Empty project/ }).focus();
  await beginEmpty(page);
}

test.describe("what the tutorials say", () => {
  test.beforeEach(async ({ page }) => openEditor(page));

  test("makes a first screen", async ({ page }) => {
    await read(page, "Your first screen");
    await at(page, "Draw a box");
    await show(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("b");
    await dragCanvas(page, { x: 120, y: 330 }, { x: 500, y: 380 });
    await next(page);

    await at(page, "Write on it");
    await show(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("t");
    await clickCanvas(page, { x: 200, y: 345 });
    await expect(canvasText(page)).toBeVisible();
    await page.keyboard.type("Welcome to Los Santos");
    await clickCanvas(page, { x: 320, y: 100 });
    expect((await readTextDraws(page)).map(({ text }) => text)).toContain("Welcome to Los Santos");
    await next(page);

    await at(page, "Make it look right");
    await clickCanvas(page, { x: 130, y: 370 });
    await show(page);
    await expect(properties(page).getByRole("button", { name: "Pick the box color" })).toBeVisible();
    await next(page);

    await at(page, "Line them up");
    await dragCanvas(page, { x: 60, y: 300 }, { x: 560, y: 420 });
    await expect(page.getByRole("status")).toHaveText("2 TextDraws, 2 selected");
    await page.keyboard.press("ControlOrMeta+g");
    expect(await readUnits(page)).toHaveLength(1);
    await next(page);

    await at(page, "See it, and take it along");
    await show(page);
    await page.getByRole("banner").getByRole("button", { name: "Preview" }).click();
    await expect(page.getByRole("dialog", { name: "Preview" })).toBeVisible();
    await page.keyboard.press("Escape");
    await next(page);
    await expect(help(page).getByRole("button", { name: "Your first screen, done" })).toBeVisible();
  });

  test("makes a speedometer", async ({ page }) => {
    await read(page, "A speedometer that moves");
    await at(page, "Draw the dial");
    await show(page);
    await takePiece(page, "Radial progress");
    await dragCanvas(page, { x: 400, y: 200 }, { x: 500, y: 300 });
    await next(page);

    await at(page, "Make it yours");
    await show(page);
    await properties(page).getByRole("spinbutton", { name: "Full" }).fill("64");
    await page.keyboard.press("Enter");
    await properties(page).getByRole("button", { name: "Own", exact: true }).click();
    await properties(page).getByRole("textbox", { name: "Own text" }).fill("128");
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await readPieces(page))[0]).toMatchObject({ kind: "radial", values: { full: 64 } });
    expect((await readTextDraws(page)).map(({ text }) => text)).toContain("128");
    await next(page);

    await at(page, "Put it in its corner");
    await show(page);
    await next(page);

    await at(page, "Add the fuel");
    await show(page);
    await takePiece(page, "Progress bar");
    await dragCanvas(page, { x: 250, y: 280 }, { x: 380, y: 300 });
    await page.keyboard.press("F2");
    await page.keyboard.type("fuel");
    await page.keyboard.press("Enter");
    expect((await readPieces(page)).map(({ name }) => name)).toContain("fuel");
    await next(page);

    await at(page, "Take the code along");
    await clickCanvas(page, { x: 402, y: 250 });
    await show(page);
    await next(page);
    await at(page, "Make it move");
    await next(page);
  });

  test("makes a shop players can click, and its code", async ({ page }) => {
    await read(page, "A shop players can click");
    await at(page, "Begin with a window");
    await show(page);
    await takePiece(page, "Window");
    await dragCanvas(page, { x: 200, y: 100 }, { x: 440, y: 380 });
    await doubleClickWords(page);
    await type(page, "Weapons");
    await next(page);

    await at(page, "Add a button");
    await takePiece(page, "Rounded button");
    await dragCanvas(page, { x: 220, y: 140 }, { x: 420, y: 170 });
    await doubleClickWords(page);
    await type(page, "Desert Eagle");
    expect((await readTextDraws(page)).map(({ text }) => text)).toEqual(expect.arrayContaining(["Weapons", "Desert Eagle"]));
    await next(page);

    await at(page, "Make a list of it");
    await clickCanvas(page, { x: 230, y: 145 });
    await page.keyboard.press("ControlOrMeta+Shift+d");
    await page.keyboard.type("1");
    await page.keyboard.press("Tab");
    await page.keyboard.type("4");
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await readPieces(page)).filter(({ kind }) => kind === "button").length).toBe(4);
    await next(page);

    await at(page, "Try the click");
    expect((await readTextDraws(page)).filter(({ selectable, text }) => selectable && text === "Desert Eagle")).toHaveLength(4);
    await page.getByRole("banner").getByRole("button", { name: "Preview" }).click();
    await expect(page.getByRole("dialog", { name: "Preview" }).getByText("Hover color")).toBeVisible();
    await page.keyboard.press("Escape");
    await next(page);

    await at(page, "Answer the click");
    await help(page).getByRole("button", { name: "Begin with a template" }).click();
    await expect(onTab(page)).toHaveText("Start");
    await expect(help(page)).toBeVisible();
  });

  test("makes one button of many copies", async ({ page }) => {
    await read(page, "One button, many copies");
    await show(page);
    await takePiece(page, "Rounded button");
    await dragCanvas(page, { x: 100, y: 100 }, { x: 220, y: 130 });
    await next(page);

    await at(page, "Save it");
    await page.keyboard.press("ControlOrMeta+Alt+k");
    await next(page);

    await at(page, "Put it where you need it");
    await show(page);
    await tool(page, "Prefab").click();
    await page.locator("[aria-label='Your own'] [data-slot=put-tile]").first().click();

    await clickCanvas(page, { x: 300, y: 180 });
    await page.keyboard.press("ControlOrMeta+d");
    await expect.poll(async () => page.evaluate("window.__SATD__.document.getState().history.present.state.groups.filter(({ copy }) => copy !== undefined).length")).toBe(3);
    await next(page);

    await at(page, "Change all of them at once");
    await clickCanvas(page, { x: 110, y: 105 });
    await properties(page).getByRole("button", { name: "Edit the original" }).click();
    await expect(page.locator("[data-tab]")).toHaveCount(2);
    await tab(page, "Untitled").click();
    await next(page);

    await at(page, "Give each its own words");
    await next(page);
  });

  test("has colors everywhere from one palette", async ({ page }) => {
    await setTextDraws(page, [{ id: "a", name: "A", text: "Hi", color: 0xF2C14EFF, position: { x: 100, y: 100 } }]);
    await read(page, "Your colors, everywhere");
    await clickCanvas(page, { x: 400, y: 400 });
    await show(page);
    await page.getByRole("button", { name: "New palette" }).click();
    await page.getByRole("menuitem", { name: "From this project's colors" }).click();
    await expect.poll(async () => page.evaluate("window.__SATD__.document.getState().history.present.state.palettes.length")).toBe(1);

    for (const title of ["Make a palette", "Name its colors", "Use them", "Change one"]) {
      await at(page, title);
      await next(page);
    }
  });

  test("gets a screen into a gamemode", async ({ page }) => {
    await addTextDraw(page);
    await read(page, "Into your gamemode");
    await show(page);
    await pickFromMenu(page, /^Export to Pawn/, "Export");

    const dialog = page.getByRole("dialog", { name: "Export to Pawn" });

    await dialog.getByRole("switch", { name: "Functions" }).click();
    await dialog.getByRole("switch", { name: "Ready for a gamemode" }).click();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    for (const title of ["Write it as functions", "Put it in your script", "Show it", "Hide it", "Answer clicks", "Change it while it shows"]) {
      await at(page, title);
      await next(page);
    }

    await page.getByRole("application", { name: "Canvas" }).focus();
    await expect(await openPawn(page)).toContainText("stock Show");
    await expect(saveStatus(page)).toHaveText("Saved");
  });
});
