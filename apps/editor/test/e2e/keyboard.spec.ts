import type { Page } from "@playwright/test";

import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { createTextDraw, EFont } from "@satd/model";
import { SCENES } from "../../src/core/consts/scene.const.ts";

import { readEdges, readStop, walk } from "./helpers/access.helper.ts";
import { codeField, openText, readText } from "./helpers/code.helper.ts";
import { addTextDraw, canvasText, layer, property, putInMiddle, readSelection, readTextDraws, setTextDraws, tool } from "./helpers/document.helper.ts";
import { playGame, removeFolder, writeGameFolder } from "./helpers/game.helper.ts";
import { menuField } from "./helpers/menu.helper.ts";
import { keepShop } from "./helpers/palette.helper.ts";
import { prefabPicker, prefabSection, readParts } from "./helpers/prefab.helper.ts";
import { closeSettings, onTab, openEditor, openSettings, renameDocument, tab, toast, withoutFilePickers } from "./helpers/project.helper.ts";
import { beginEmpty, beginProject } from "./helpers/start.helper.ts";
import { readCamera } from "./helpers/stores.helper.ts";
import { readTextDraw } from "./helpers/tool.helper.ts";
import { NEVER_VISITED, visitFirst } from "./helpers/visit.helper.ts";



/**
 * @description
 * Three pictures beside one another
 */
const ICONS = ["A", "B", "C"].map((name, index) => createTextDraw({ id: name, name, font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100 + index * 100, y: 100 }, textSize: { x: 40, y: 30 } }));

/**
 * @description
 * Press keys, one after another
 *
 * @param page - The page the editor is on
 * @param keys - The keys
 * @returns A promise that settles once they were pressed
 */
async function press(page: Page, ...keys: ReadonlyArray<string>): Promise<void> {
  for (const key of keys) {
    await page.keyboard.press(key);
  }
}

/**
 * @description
 * Expect a screen reader to be told something, once
 *
 * @param page - The page the editor is on
 * @param words - What it is told
 * @returns A promise that settles once it was
 */
async function expectSaid(page: Page, words: RegExp | string): Promise<void> {
  await expect(page.locator("[data-slot=announcer] p").last()).toHaveText(words);
}

/*
 * The whole editor without a mouse: nothing here clicks. The keys are the ones a user presses, and what has the focus is read after them.
 */

test.describe("the editor without a mouse", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openEditor(page);
  });

  test("goes from an empty editor to an exported file", async ({ page }) => {
    const canvas = page.getByRole("application", { name: "Canvas" });

    // A text, typed in right away, and back to the canvas.
    await press(page, "t", "Enter");
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("Speed");
    await press(page, "Escape");
    await expect(canvas).toBeFocused();

    // A box in the middle, whose color is left as it is, moved and resized from the canvas.
    await press(page, "b", "Enter");
    await expect(page.getByRole("dialog", { name: "Box color" })).toBeVisible();
    await press(page, "Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    const before = await readTextDraw(page, "TextDraw2");

    await press(page, "Shift+ArrowRight", "ArrowDown", "ControlOrMeta+ArrowRight", "ControlOrMeta+Shift+ArrowDown");

    const after = await readTextDraw(page, "TextDraw2");

    expect([after.position.x - before.position.x, after.position.y - before.position.y]).toEqual([10, 1]);
    expect(after.textSize.x).toBe(before.textSize.x + 11);
    expect(after.letterSize.y).toBeGreaterThan(before.letterSize.y);

    // Renamed in the list of layers, which has the focus afterward.
    await press(page, "F2");
    await page.keyboard.type("Panel");
    await press(page, "Enter");
    await expect(page.getByRole("tree", { name: "Layers" })).toBeFocused();
    await expect(layer(page, "Panel")).toBeVisible();

    // And out as a file, from the dialog.
    await press(page, "ControlOrMeta+e");

    const dialog = page.getByRole("dialog", { name: "Export to Pawn" });

    await expect(codeField(dialog, "Exported code")).toContainText("Panel");
    await expect(dialog.getByRole("button", { name: "Copy" })).toBeFocused();
    await press(page, "Shift+Tab");
    await expect(dialog.getByRole("button", { name: "Download" })).toBeFocused();

    const [download] = await Promise.all([page.waitForEvent("download"), press(page, "Enter")]);
    const code = await readFile(await download.path(), "utf8");

    expect(code).toContain("Panel = TextDrawCreate(");
    expect(code).toContain("\"Speed\"");

    await press(page, "Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("tree", { name: "Layers" })).toBeFocused();
  });

  test("stops at everything with the Tab key, in order, with a frame around each and nothing over it", async ({ page }) => {
    await setTextDraws(page, ICONS);
    await press(page, "n");

    const stops = await walk(page);
    const names = stops.map(stop => stop.name);
    const places = [/^button File/, /^button Select/, /^tab Untitled/, /^button Code/, /^application Canvas/, /^input Name/, /^button Toggle properties/, /^spinbutton Position X/, /^separator Resize side/, /^separator Resize properties and layers/, /^tab Layers/, /^button Toggle layers/, /^tree Layers/, /^button No issues/].map(name => names.findIndex(stop => name.test(stop)));

    expect(stops.length).toBeGreaterThan(30);
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((first, second) => first - second));
    expect(stops.filter(stop => !stop.isFramed).map(stop => stop.name)).toEqual([]);
    expect(stops.filter(stop => !stop.isInView).map(stop => stop.name)).toEqual([]);
  });

  test("stops at the palettes with the Tab key: at the way to make one, at each with what is done to it, and once at the colors of one that is open", async ({ page }) => {
    await keepShop(page);

    const section = page.getByRole("region", { name: "Palettes" });

    await section.getByRole("button", { name: /^Los Santos, / }).press("Enter");
    await section.getByRole("button", { name: "New palette" }).focus();

    const stops = await walk(page, 5);

    expect(stops.map(stop => stop.name)).toEqual([
      expect.stringMatching(/^button Los Santos, 2 colors/),
      expect.stringMatching(/^button Add a color to Los Santos/),
      expect.stringMatching(/^button More of Los Santos/),
      expect.stringMatching(/^button gold/),
      expect.not.stringMatching(/^button ink/),
    ]);
    expect(stops.filter(stop => !stop.isFramed || !stop.isInView).map(stop => stop.name)).toEqual([]);
  });

  test("stops at everything in the preview with the Tab key, each with a frame, and never leaves it for the editor under it", async ({ page }) => {
    await setTextDraws(page, [
      { name: "Buy", font: EFont.SPRITE, text: "LD_TEST:white", position: { x: 100, y: 100 }, textSize: { x: 80, y: 40 }, selectable: true },
      { name: "Sell", font: EFont.SPRITE, text: "LD_TEST:white", position: { x: 300, y: 100 }, textSize: { x: 80, y: 40 }, selectable: true },
    ]);
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByRole("group", { name: "The game's screen" })).toBeFocused();

    const stops = await walk(page);

    expect(stops.map(stop => stop.name)).toEqual([
      "button Buy, LD_TEST:white",
      "button Sell, LD_TEST:white",
      "button Copy the line that starts the selection",
      "switch HUD",
      "switch Chat",
      "switch Selecting",
      "switch Click areas",
      "button Pick the hover color",
      "input Hover color",
      "button Back to editingEsc",
      "button Game files",
    ]);
    expect(stops.filter(stop => !stop.isFramed)).toEqual([]);
  });

  test("stops at no part of a panel that scrolls, but at what it holds", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 480 });
    await setTextDraws(page, Array.from({ length: 24 }, (_, index) => ({ name: `Icon${index}`, font: EFont.SPRITE, text: "hud:radardisc", textSize: { x: 40, y: 30 } })));
    await press(page, "n");
    await page.getByRole("textbox", { name: "Name", exact: true }).focus();

    const stops = await walk(page, 50);

    expect(stops.map(stop => stop.name)).toContainEqual(expect.stringMatching(/^tree Layers/));

    expect(stops.map(stop => stop.name)).toContainEqual(expect.stringMatching(/^spinbutton Position X/));
    expect(stops.filter(stop => stop.name.startsWith("div")).map(stop => stop.name)).toEqual([]);
  });

  test("scrolls what the Tab key goes to into view with the whole of its frame", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });
    await openSettings(page, "Shortcuts");
    await page.getByRole("textbox", { name: "Search commands" }).focus();

    const stops = await walk(page, 60);

    expect(stops.length).toBeGreaterThan(50);
    expect(stops.filter(stop => !stop.isInView).map(stop => stop.name)).toEqual([]);
  });

  test("shows the frame around the canvas and around code whole, over the numbers of the lines too", async ({ page }) => {
    await setTextDraws(page, ICONS);
    await openText(page);
    await page.getByRole("application", { name: "Canvas" }).focus();
    await press(page, "F6");
    await expect(codeField(page, "Text of the document")).toBeFocused();
    expect(new Set(await readEdges(page.locator(".cm-editor")))).toEqual(new Set(["90, 169, 255"]));

    await press(page, "Shift+F6");
    expect(new Set(await readEdges(page.getByRole("application", { name: "Canvas" })))).toEqual(new Set(["90, 169, 255"]));

    // The colors of a light contrast theme are dark ones on white, and the canvas is dark itself.
    await page.emulateMedia({ forcedColors: "active", colorScheme: "light" });
    expect(new Set(await readEdges(page.getByRole("application", { name: "Canvas" })))).toEqual(new Set(["140, 196, 255"]));
  });

  test("goes from part to part with F6 and back with Shift, out of a field and into a toast too", async ({ page }) => {
    await addTextDraw(page);
    await openText(page);
    await page.getByRole("application", { name: "Canvas" }).focus();

    const names: Array<string | undefined> = [];

    for (let step = 0; step < 8; step++) {
      await press(page, "F6");
      names.push((await readStop(page))?.name);
    }

    expect(names).toEqual([
      expect.stringMatching(/^textbox Text of the document/),
      expect.stringMatching(/^textarea Text$/),
      expect.stringMatching(/^tree Layers/),
      expect.stringMatching(/^button No issues/),
      expect.stringMatching(/^button File/),
      expect.stringMatching(/^button Select/),
      expect.stringMatching(/^tab Untitled/),
      expect.stringMatching(/^application Canvas/),
    ]);

    await press(page, "F6");
    await expect(codeField(page, "Text of the document")).toBeFocused();

    // A toast is a part as well, for as long as there is one, and gives the focus back to the canvas once it is dismissed.
    await page.evaluate("window.__SATD__.document.getState().select([])");
    await openSettings(page);
    await page.getByRole("button", { name: "Reset settings" }).press("Enter");
    await page.getByRole("alertdialog").getByRole("button", { name: /^Reset/ }).press("Enter");
    await expect(toast(page, "Settings reset")).toBeVisible();
    await press(page, "F6");
    await expect(page.getByRole("group", { name: "Settings reset" })).toBeFocused();
    await press(page, "F6");
    expect((await readStop(page))?.name).not.toContain("Settings reset");
  });

  test("leaves what lies under a dialog alone from a toast beside it, whether the keys or a click went there", async ({ page }) => {
    await addTextDraw(page);

    const settings = await openSettings(page);

    await settings.getByRole("button", { name: "Reset settings" }).press("Enter");
    await page.getByRole("alertdialog").getByRole("button", { name: /^Reset/ }).press("Enter");
    await toast(page, "Settings reset").getByText("Settings reset").click();
    await press(page, "Delete", "t", "Control+z");
    await press(page, "F6", "F6", "Backspace", "b");

    expect(await readSelection(page)).toEqual(["TextDraw1"]);
    await expect(settings).toBeVisible();

    // The Tab key goes from the toast to the dialog either way, and so does the focus once the toast is dismissed.
    while (await toast(page, "Settings reset").locator(":focus").or(page.locator("[data-slot=toast]:focus")).count() === 0) {
      await press(page, "F6");
    }

    await press(page, "Shift+Tab");
    await expect(settings.locator(":focus")).toHaveCount(1);
    await press(page, "F6");
    await toast(page, "Settings reset").getByRole("button", { name: "Dismiss" }).press("Enter");
    await expect(toast(page, "Settings reset")).toHaveCount(0);
    await expect(settings.locator(":focus")).toHaveCount(1);

    await closeSettings(page);
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");

    // The text is opened under a dialog as well, and the keys stay in that.
    await press(page, "Control+e");
    await expect(page.getByRole("dialog", { name: "Export to Pawn" })).toBeVisible();
    await press(page, "Control+j");
    await expect(page.locator(".cm-content[aria-label='Text of the document']")).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Export to Pawn" }).locator(":focus")).toHaveCount(1);
  });

  test("goes through the tabs of the open projects, to one, closes it and renames it, with the arrow keys, Enter, Delete and F2", async ({ page }) => {
    await addTextDraw(page);
    await renameDocument(page, "First");

    for (const name of ["Second", "Third"]) {
      await beginProject(page);
      await addTextDraw(page);
      await renameDocument(page, name);
    }

    // The bar over the canvas is a part of the editor, between the toolbox and the canvas, and starts at the tab that is on.
    await page.getByRole("application", { name: "Canvas" }).focus();
    await press(page, "Shift+F6");
    await expect(tab(page, "Third")).toBeFocused();
    expect((await readStop(page))?.isFramed).toBe(true);

    await press(page, "Home", "ArrowRight");
    await expect(tab(page, "Second")).toBeFocused();
    await expect(tab(page, "Third")).toHaveAttribute("aria-selected", "true");
    await press(page, "Enter");
    await expect(tab(page, "Second")).toHaveAttribute("aria-selected", "true");
    await expect(tab(page, "Second")).toBeFocused();

    await press(page, "F2");
    await expect(page.getByRole("textbox", { name: "Project name" })).toBeFocused();
    await page.keyboard.type("Radar");
    await press(page, "Enter");
    await expect(tab(page, "Radar")).toBeFocused();

    await press(page, "Delete");
    await expect(tab(page, "Radar")).toHaveCount(0);
    await expect(tab(page, "Third")).toBeFocused();

    // The last one leaves the start page in its place, whose tab has the keys then.
    await press(page, "Delete");
    await expect(page.locator("[data-tab]")).toHaveCount(1);
    await press(page, "Delete");
    await expect(tab(page, "Start")).toBeFocused();

    // The page itself is the next area, with what begins a project first.
    await press(page, "F6");
    expect(await readStop(page)).toMatchObject({ isFramed: true });
    await expect(page.getByRole("main", { name: "Start" }).locator(":focus")).toHaveCount(1);
  });

  test("keeps the focus in a menu and in a list of choices until they are closed, which F6 would leave open behind it", async ({ page }) => {
    await press(page, "t");
    await putInMiddle(page);

    const canvas = page.getByRole("application", { name: "Canvas" });

    await canvas.focus();
    await press(page, "Shift+F10", "F6");
    await expect(page.getByRole("menu")).toBeFocused();
    await press(page, "Escape");
    await expect(page.getByRole("menu")).toBeHidden();
    await expect(canvas).toBeFocused();

    const font = page.getByRole("combobox", { name: "Font" });

    await font.focus();
    await press(page, "Enter");
    await expect(page.getByRole("option", { name: "1 · Aharoni Bold" })).toBeFocused();
    await press(page, "F6", "ArrowDown", "Enter");
    await expect(font).toBeFocused();
    expect((await readTextDraw(page, "TextDraw1")).font).toBe(EFont.PRICEDOWN - 1);
  });

  test("picks layers apart, and has the menu of what is picked under the row", async ({ page }) => {
    // The menu is as long as a low window is high, and is moved up there to show whole.
    await page.setViewportSize({ width: 1280, height: 1500 });
    await setTextDraws(page, ICONS);
    await press(page, "n", "F6", "F6");
    await expect(page.getByRole("tree", { name: "Layers" })).toBeFocused();
    expect(await readSelection(page)).toEqual(["C"]);

    await press(page, "ControlOrMeta+ArrowDown", "ControlOrMeta+ArrowDown");
    expect(await readSelection(page)).toEqual(["C"]);
    await press(page, "Space");
    expect(await readSelection(page)).toEqual(["C", "A"]);
    await expect(layer(page, "A")).toHaveAttribute("aria-selected", "true");
    await expect(layer(page, "B")).toHaveAttribute("aria-selected", "false");

    await press(page, "ControlOrMeta+Shift+h");
    await expect(layer(page, "A")).toHaveAccessibleName(/, hidden$/);

    // An open menu hides everything around it from a screen reader, the row too.
    const row = (await layer(page, "A").boundingBox())!;

    await press(page, "Shift+F10");

    const menu = (await page.getByRole("menu").boundingBox())!;

    expect(Math.abs(menu.y - (row.y + row.height))).toBeLessThan(12);

    await press(page, "Escape");
    await expect(page.getByRole("tree", { name: "Layers" })).toBeFocused();
  });

  test("chooses, pans and zooms on the canvas, and tells a screen reader once what a held key led to", async ({ page }) => {
    await setTextDraws(page, ICONS);

    const canvas = page.getByRole("application", { name: "Canvas" });

    await canvas.focus();
    await expect(page.locator("[data-slot=announcer] p").filter({ hasText: "3 TextDraws added" })).toHaveCount(1);
    await expect(canvas).toHaveAccessibleDescription("The game's screen, 640 × 448, with 3 TextDraws. Nothing is selected. N selects the next one.");
    await press(page, "n", "n");
    await expectSaid(page, "B selected, sprite");
    await expect(canvas).toHaveAccessibleDescription(/B is selected: sprite, hud:radardisc, at 200, 100, 40 × 30\.$/);

    // What is said is counted while the key repeats.
    await page.evaluate(`(() => {
      window.said = [];
      new MutationObserver(records => window.said.push(...records.flatMap(record => [...record.addedNodes].map(node => node.textContent))))
        .observe(document.querySelector("[data-slot=announcer]"), { childList: true });
    })()`);

    for (let repeat = 0; repeat < 15; repeat++) {
      await page.keyboard.down("ArrowRight");
    }

    await page.keyboard.up("ArrowRight");
    await expectSaid(page, "Moved to 215, 100");
    expect(await page.evaluate("window.said")).toEqual(["Moved to 215, 100"]);

    await press(page, "ControlOrMeta+ArrowRight");
    await expectSaid(page, "Resized to 41 × 30");
    await press(page, "ControlOrMeta+z");
    await expectSaid(page, "Undid resize. Resized to 40 × 30");

    const { y } = await readCamera(page);

    await press(page, "PageDown");
    expect((await readCamera(page)).y).toBeGreaterThan(y);
    await press(page, "ControlOrMeta+0");
    await expectSaid(page, "Zoom: 100%");
    await press(page, "Delete");
    await expectSaid(page, "B deleted, 2 left");
    expect((await readTextDraws(page)).map(textdraw => textdraw.name)).toEqual(["A", "C"]);
  });

  test("goes into a text on the canvas, types in it and comes out again with the keys alone, and tells a screen reader of it", async ({ page }) => {
    await setTextDraws(page, [createTextDraw({ id: "Title", name: "Title", text: "Hi", position: { x: 100, y: 100 } })]);

    const canvas = page.getByRole("application", { name: "Canvas" });

    await canvas.focus();
    await expect(page.locator("[data-slot=announcer] p").filter({ hasText: "Title added" })).toHaveCount(1);
    await press(page, "n", "Enter");
    await expect(canvasText(page)).toBeFocused();
    await expect(canvasText(page)).toHaveAccessibleDescription("Enter for a new line, Escape when you are done");
    await page.keyboard.type("Shop");
    await press(page, "Enter");
    await page.keyboard.type("Open");
    await press(page, "Escape");
    await expect(canvas).toBeFocused();
    await expectSaid(page, "Done typing. Title is selected.");
    expect((await readTextDraw(page, "Title")).text).toBe("Shop~n~Open");

    // The keys are the canvas's again, and the Tab key goes on from the text to what follows the canvas, as from the canvas itself.
    await press(page, "ArrowRight");
    expect((await readTextDraw(page, "Title")).position.x).toBe(101);
    await press(page, "Tab");

    const next = await readStop(page);

    await canvas.focus();
    await press(page, "Enter");
    await expect(canvasText(page)).toBeFocused();
    await press(page, "Tab");
    await expect(canvasText(page)).toHaveCount(0);
    expect(await readStop(page)).toEqual(next);
    await press(page, "Shift+Tab");
    await expect(canvas).toBeFocused();
  });

  test("gives the focus to the canvas from every field that is left with Escape, and keeps it in a dialog", async ({ page }) => {
    await setTextDraws(page, ICONS);
    await press(page, "n");

    const canvas = page.getByRole("application", { name: "Canvas" });

    for (const field of [property(page, "Name"), property(page, "Position X"), property(page, "Tint"), property(page, "Picture, texture"), page.getByRole("textbox", { name: "Zoom", exact: true })]) {
      await field.focus();
      await press(page, "Escape");
      await expect(canvas).toBeFocused();
    }

    // The keys act on what is selected again, and what was selected still is.
    await press(page, "ArrowRight");
    expect((await readTextDraw(page, "C")).position.x).toBe(301);

    const dialog = await openSettings(page, "Canvas");
    const nudge = dialog.getByRole("spinbutton", { name: "Nudge", exact: true });

    await nudge.fill("7");
    await press(page, "Escape");
    await expect(nudge).toBeFocused();
    await expect(nudge).toHaveValue("1");
    await press(page, "Escape");
    await expect(dialog).toBeHidden();
  });

  test("keeps the keys in a dialog as something beside it is pressed that does not close it, and from the editor behind", async ({ page }) => {
    await setTextDraws(page, ICONS);

    const dialog = page.getByRole("dialog");
    const hasFocus = async (): Promise<boolean> => page.evaluate("document.activeElement.closest('[role=dialog]') !== null");

    for (const keys of ["ControlOrMeta+,", "ControlOrMeta+k", "ControlOrMeta+e"]) {
      await layer(page, "A").click();
      await press(page, keys);
      await expect.poll(hasFocus).toBe(true);
      // The right button does the same, and brings a menu of the browser that has the keys.
      await page.mouse.click(20, 700, { button: "middle" });
      expect(await hasFocus()).toBe(true);
      await press(page, "Delete", "t");
      await expect(dialog).toBeVisible();
      await press(page, "Escape");
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("toolbar", { name: "Tools" }).getByRole("button", { name: "Select", exact: true })).toHaveAttribute("aria-pressed", "true");
      expect(await readTextDraws(page)).toHaveLength(3);
    }
  });

  test("runs what works while typing from every field a name is typed in, with that name", async ({ page }) => {
    await withoutFilePickers(page);
    await openEditor(page);
    await setTextDraws(page, [createTextDraw({ id: "a", name: "Title" })]);

    /**
     * @description
     * Save the project from the field that has the focus, and read what the file has
     *
     * @returns A promise that settles with the text of the file
     */
    const save = async (): Promise<string> => {
      const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);

      return readFile(await download.path(), "utf8");
    };

    // On its row of the layers, whose own keys have no part in it.
    await layer(page, "Title").dblclick();
    await page.keyboard.type("Heading");
    await page.keyboard.press("ControlOrMeta+ArrowLeft");
    await page.keyboard.press("ControlOrMeta+k");
    await expect(menuField(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("textbox", { name: "TextDraw name" })).toBeFocused();
    await expect(page.getByRole("textbox", { name: "TextDraw name" })).toHaveValue("Heading");
    expect(await save()).toContain("\"Heading\"");
    await expect(layer(page, "Heading")).toBeVisible();
    await expect(page.getByRole("tree", { name: "Layers" })).toBeFocused();

    // On the tab of the project.
    await page.getByRole("button", { name: "File", exact: true }).click();
    await page.getByRole("menuitem", { name: "Rename project" }).click();
    await page.keyboard.type("Shop");
    expect(await save()).toContain("\"Shop\"");
    await expect(onTab(page)).toHaveText("Shop");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

    // In the picker of the prefabs.
    await layer(page, "Heading").click();
    await page.keyboard.press("ControlOrMeta+Alt+k");
    await expect(prefabSection(page)).toContainText("Copy of Prefab 1");
    await page.keyboard.press("p");
    await page.keyboard.press("p");
    await prefabPicker(page).getByRole("button", { name: "More of Prefab 1" }).click();
    await page.getByRole("menuitem", { name: "Rename" }).click();
    await page.keyboard.type("Card");
    await save();
    await expect(prefabPicker(page).getByRole("button", { name: "More of Card" })).toBeVisible();
  });

  test("gives the focus to the canvas as the last of the layers is deleted from their list", async ({ page }) => {
    await setTextDraws(page, ICONS);
    await press(page, "n", "F6", "F6", "ControlOrMeta+a", "Delete");
    await expect(page.getByText("No TextDraws yet")).toBeVisible();
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });

  test("keeps the focus where it was as what has it goes away", async ({ page }) => {
    const dialog = await openSettings(page, "Shortcuts");

    await dialog.getByRole("button", { name: /^Remove .+ from Duplicate$/ }).focus();
    await press(page, "Shift+Tab", "Tab", "Enter");
    await expect(dialog.getByRole("button", { name: "Add a shortcut to Duplicate" })).toBeFocused();

    // Recorded, it is another button in the place of the one that was pressed.
    await press(page, "Enter", "ControlOrMeta+Shift+d");
    expect((await readStop(page))?.name).toMatch(/Duplicate/);

    // Nothing is left to reset, and the button that did it is disabled.
    await dialog.getByRole("button", { name: "Reset the shortcuts of Duplicate" }).focus();
    await press(page, "Enter");
    expect((await readStop(page))?.name).toMatch(/Duplicate/);
  });

  test("picks a color of the text, and leaves the text with Escape and Tab", async ({ page }) => {
    await setTextDraws(page, [createTextDraw({ id: "Title", name: "Title", text: "Hi", color: 0xFF0000FF })]);
    await openText(page);

    const field = codeField(page, "Text of the document");

    await field.focus();
    await press(page, "ControlOrMeta+Home");

    for (const line of (await readText(page)).split("\n")) {
      if (line.includes("color:")) {
        break;
      }

      await press(page, "ArrowDown");
    }

    await press(page, "Alt+Enter");
    await expect(page.getByRole("dialog", { name: "Color" })).toBeVisible();
    await page.getByRole("slider", { name: "Hue" }).press("End");
    await page.getByRole("slider", { name: "Alpha" }).press("Home");
    await press(page, "Escape");
    await expect(field).toBeFocused();
    expect(await readText(page)).toMatch(/color: #FF000000/i);

    await press(page, "Escape", "Tab");
    expect((await readStop(page))?.name).not.toContain("Text of the document");
  });

  test("opens the colors of a vehicle at the one it has, and goes through them with the arrow keys", async ({ page }) => {
    await setTextDraws(page, [createTextDraw({ id: "Car", name: "Car", font: EFont.PREVIEW, text: "_", textSize: { x: 96, y: 96 }, preview: { model: 411, vehicleColors: [3, -1] } })]);
    await press(page, "n");
    await page.getByRole("button", { name: "Pick vehicle color 1" }).focus();
    await press(page, "Enter");
    await expect(page.getByRole("option", { name: "3", exact: true })).toBeFocused();
    await press(page, "ArrowDown", "ArrowRight", "Enter");
    expect((await readTextDraw(page, "Car")).preview.vehicleColors).toEqual([20, -1]);
    await press(page, "Escape");
    await expect(page.getByRole("button", { name: "Pick vehicle color 1" })).toBeFocused();
  });

  test("picks a sprite with the arrow keys, from the search down to the pictures, and the first one a search finds with Enter", async ({ page }) => {
    const folder = await writeGameFolder();

    await playGame(page, folder);
    await press(page, "s", "Enter");
    await expect(page.getByRole("searchbox", { name: "Search sprites" })).toBeFocused();
    await expect(page.getByRole("group", { name: "hud" }).getByRole("button")).toHaveCount(2);
    await press(page, "ArrowDown", "ArrowRight");
    await expect(page.getByRole("button", { name: /^hud:radar_centre/ })).toBeFocused();
    await press(page, "Enter");
    await expect(page.getByRole("dialog", { name: "Pick a sprite" })).toBeHidden();
    expect((await readTextDraw(page, "TextDraw1")).text).toBe("hud:radar_centre");

    await page.getByRole("application", { name: "Canvas" }).focus();
    await press(page, "Enter");
    await expect(page.getByRole("searchbox", { name: "Search sprites" })).toBeFocused();
    await page.keyboard.type("chit");
    await expect(page.getByRole("button", { name: /^LD_TEST:chit/ })).toBeVisible();
    await press(page, "Enter");
    await expect(page.getByRole("dialog", { name: "Pick a sprite" })).toBeHidden();
    expect((await readTextDraw(page, "TextDraw1")).text).toBe("LD_TEST:chit");

    // The button that aligned two of them goes away once none is selected. The keys are the canvas's after the next pick, and no button's.
    await press(page, "t");
    await putInMiddle(page);
    await press(page, "ControlOrMeta+a");
    await page.getByRole("button", { name: "Align left" }).click();
    await press(page, "Escape", "s", "Enter");
    await expect(page.getByRole("searchbox", { name: "Search sprites" })).toBeFocused();
    await page.keyboard.type("chit");
    await expect(page.getByRole("button", { name: /^LD_TEST:chit/ })).toBeVisible();
    await press(page, "Enter");
    await expect(page.getByRole("dialog", { name: "Pick a sprite" })).toBeHidden();
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await removeFolder(folder);
  });

  test("makes a prefab, puts it on the canvas, opens the original and has the copies follow it", async ({ page }) => {
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("t");
    await page.keyboard.press("Enter");
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.type("Buy");
    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+Alt+k");
    await expect(prefabSection(page)).toContainText("Copy of Prefab 1");
    await page.keyboard.press("p");
    await page.keyboard.press("Enter");
    expect(await readParts(page)).toEqual(["TextDraw1: Buy", "TextDraw1: Buy"]);

    // The picker is gone through with the arrow keys, and the menu of a prefab with the Tab key from it.
    await page.keyboard.press("p");
    await page.keyboard.press("p");
    await expect(page.getByRole("searchbox", { name: "Search prefabs" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(prefabPicker(page).getByRole("button", { name: "Prefab 1 1 TextDraw" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(prefabPicker(page).getByRole("button", { name: "More of Prefab 1" })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(tab(page, "Prefab 1")).toHaveAttribute("aria-selected", "true");
    await expect(prefabPicker(page)).toBeHidden();

    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Sell");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Alt+Shift+1");
    await expect.poll(async () => readParts(page)).toEqual(["TextDraw1: Sell", "TextDraw1: Sell"]);
  });

  test("lays the project over a picture of San Andreas", async ({ page }) => {
    test.skip(SCENES.length === 0, "This version comes with none");

    const panel = page.getByRole("complementary", { name: "Properties" });
    const last = panel.getByRole("button", { name: SCENES.at(-1)!.title, exact: true });

    await panel.getByRole("combobox", { name: "Background" }).focus();
    await press(page, "Enter", "End", "Enter");
    await press(page, ...SCENES.map(() => "Tab"), "Enter");
    await expect(last).toBeFocused();
    await expect(last).toHaveAttribute("aria-pressed", "true");
  });

  test("turns on what the game shows, from the panel and from the View menu", async ({ page }) => {
    const panel = page.getByRole("complementary", { name: "Properties" });

    await panel.getByRole("switch", { name: "Money" }).focus();
    await press(page, "Space");
    await expect(panel.getByRole("switch", { name: "Money" })).toBeChecked();

    await page.getByRole("button", { name: "View", exact: true }).focus();
    await press(page, "Enter");
    await page.getByRole("menuitem", { name: "HUD" }).press("ArrowRight");
    await expect(page.getByRole("menuitemcheckbox", { name: "Map" })).toBeFocused();
    await press(page, "Space");
    await expect(page.getByRole("menuitemcheckbox", { name: "Map" })).toHaveAttribute("aria-checked", "true");
    await press(page, "Escape", "Escape");
    await expect(panel.getByRole("switch", { name: "Map", exact: true })).toBeChecked();
  });

  test("turns a list of choices, a switch and a slider with the keys the pattern of each has", async ({ page }) => {
    await setTextDraws(page, [createTextDraw({ id: "Title", name: "Title", text: "Hi" })]);
    await press(page, "n");

    const panel = page.getByRole("complementary", { name: "Properties" });

    await panel.getByRole("combobox", { name: "Font" }).focus();
    await press(page, "Enter", "ArrowDown", "Enter");
    await expect(panel.getByRole("combobox", { name: "Font" })).toBeFocused();
    expect((await readTextDraw(page, "Title")).font).toBe(EFont.PRICEDOWN - 1);

    await panel.getByRole("switch", { name: "Use box" }).focus();
    await press(page, "Space");
    expect((await readTextDraw(page, "Title")).useBox).toBe(true);

    await panel.getByRole("button", { name: "Pick the color", exact: true }).focus();
    await press(page, "Enter");
    await page.getByRole("slider", { name: "Alpha" }).press("Home");
    expect((await readTextDraw(page, "Title")).color % 256).toBe(0);
    await press(page, "Escape");
    await expect(panel.getByRole("button", { name: "Pick the color", exact: true })).toBeFocused();
  });
});

test.describe("the first use without a mouse", () => {
  test.use({ storageState: NEVER_VISITED });

  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  test("goes through what is asked and around again, picks with the arrows and Enter, and is left with Escape", async ({ page }) => {
    const dialog = await visitFirst(page);
    const stops = await walk(page);

    // The steps on top have their numbers, which those behind have a check mark in place of.
    expect(stops.map(stop => stop.name)).toEqual(["button 1Editor", "button 2Game", "button 3Assets", "combobox Language", "button Auto", "button Pans", "switch Rulers", "switch Grid", "switch Snapping", "button Skip", "button Next"]);
    expect(stops.filter(stop => !stop.isFramed || !stop.isInView)).toEqual([]);

    await press(page, "Tab", "Tab", "Tab", "Tab", "ArrowRight", "ArrowRight", "Space");
    await expect(page.locator("html")).toHaveAttribute("data-look", "light");
    await press(page, "Tab", "ArrowRight", "Enter");
    await expect(dialog.getByRole("button", { name: "Zooms" })).toHaveAttribute("aria-pressed", "true");
    await press(page, "Tab", "Tab", "Space");
    await expect(dialog.getByRole("switch", { name: "Grid" })).toBeChecked();

    // The next step, and what is on it.
    await dialog.getByRole("button", { name: "Next" }).focus();
    await press(page, "Enter");
    await expect(dialog.getByRole("button", { name: "Next" })).toBeFocused();

    const next = await walk(page);

    expect(next.map(stop => stop.name)).toEqual(["button Editor", "button 2Game", "button 3Assets", expect.stringMatching(/open\.mp$/), "button Black", "switch HUD", "switch Chat", "switch Kill list", "combobox Client", "button Skip", "button Back", "button Next"]);
    expect(next.filter(stop => !stop.isFramed || !stop.isInView)).toEqual([]);

    await press(page, "Tab", "Tab", "Tab", "ArrowRight", "Enter");
    await expect(dialog.getByRole("button", { name: "SA-MP" })).toHaveAttribute("aria-pressed", "true");
    await expect(dialog.getByRole("button", { name: "SA-MP" })).toBeFocused();

    // The color opens its picker, and has the focus again after that.
    const color = dialog.getByRole("button", { name: "Color", exact: true });

    await press(page, "Tab", "ArrowRight", "ArrowRight", "ArrowRight", "Enter");
    await expect(page.getByRole("slider", { name: "Saturation and brightness" })).toBeFocused();
    await press(page, "ArrowUp", "Escape");
    await expect(color).toHaveAttribute("aria-pressed", "true");
    await expect(color).toBeFocused();

    if (SCENES.length > 0) {
      const last = dialog.getByRole("button", { name: SCENES.at(-1)!.title, exact: true });

      // The arrows go through both rows.
      await press(page, "ArrowRight", ...SCENES.map(() => "ArrowRight"), "Enter");
      await expect(last).toHaveAttribute("aria-pressed", "true");
      await expect(last).toBeFocused();
    }

    await press(page, "Tab", "Space");
    await expect(dialog.getByRole("switch", { name: "HUD" })).toBeChecked();

    // The last step, and what is on it.
    await dialog.getByRole("button", { name: "Next" }).focus();
    await press(page, "Enter");
    await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeFocused();
    expect((await walk(page)).map(stop => stop.name)).toEqual(["button Back", "button Later", "button Editor", "button Game", "button 3Assets", "button Choose folder"]);
    await press(page, "Escape");
    await expect(dialog).toHaveCount(0);
    await beginEmpty(page);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

    // The keys are the canvas's from there on.
    await press(page, "t", "Enter");
    await expect.poll(async () => (await readTextDraws(page)).length).toBe(1);
  });

  test("is shown around with Enter alone, leaves the card for the editor and comes back to it with F6", async ({ page }) => {
    const dialog = await visitFirst(page);
    const card = page.locator("[data-area=tour]");

    await press(page, "Enter");
    await expect(dialog.getByRole("button", { name: "Back" })).toBeVisible();
    await press(page, "Enter");
    await expect(dialog.getByRole("button", { name: "Choose folder" })).toBeFocused();
    await press(page, "Tab", "Tab");
    await expect(dialog.getByRole("button", { name: "Later" })).toBeFocused();
    await press(page, "Enter");
    await beginEmpty(page);
    await expect(card.getByRole("button", { name: "Next" })).toBeFocused();

    await press(page, "Enter");
    await expect(card).toContainText("2 of 5");
    await press(page, "Shift+Tab");
    await expect(card.getByRole("button", { name: "Back" })).toBeFocused();

    // From the end of the card the Tab key goes to the top of the page.
    await press(page, "Tab", "Tab");
    await expect(page.getByRole("button", { name: "File", exact: true })).toBeFocused();

    await page.getByRole("application", { name: "Canvas" }).focus();
    await press(page, "t", "Enter");
    await expect.poll(async () => (await readTextDraws(page)).length).toBe(1);
    await expect(card).toContainText("2 of 5");

    for (let area = 0; area < 12 && await card.locator(":focus").count() === 0; area++) {
      await press(page, "F6");
    }

    await expect(card.getByRole("button", { name: "Next" })).toBeFocused();
    await press(page, "Escape");
    await expect(card).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });
});
