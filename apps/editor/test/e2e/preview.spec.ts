import type { Locator, Page } from "@playwright/test";
import type { ITextDraw } from "@satd/model";
import type { IPoint, IRect } from "@satd/viewport";

import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { layoutHealth } from "@satd/hud";
import { createTextDraw, EAlignment, EFont, EScope } from "@satd/model";

import { layer, property, readSelection, setTextDraws } from "./helpers/document.helper.ts";
import { playGame, removeFolder, writeGameFolder } from "./helpers/game.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { expectPainted } from "./helpers/paint.helper.ts";
import { waitForDrawing } from "./helpers/pixels.helper.ts";
import { onTab, openEditor, pickFromMenu, toast, waitUntilSaved, withoutFilePickers } from "./helpers/project.helper.ts";
import { paintReference } from "./helpers/reference.helper.ts";
import { readCamera, waitUntilStill } from "./helpers/stores.helper.ts";



/*
 * The preview: the screen as a player sees it, and what they do with it. The window is just as high as the preview of a screen
 * of 640 by 448 needs, so a unit of the canvas is a pixel of the screen and of the window, and what it paints can be held against the game.
 * Without the game's files there is one more line over the screen, which says so.
 */

const SCREEN = { width: 640, height: 448 };

/**
 * @description
 * The color what is pointed at takes in these tests, which nothing else on the screen has
 */
const HOVER = 0xFF00FFFF;

/**
 * @description
 * A shop with a button of each kind: text on the left with a box, text in the center, a sprite that another one lies half over,
 * one of a player's own, and one that cannot be clicked
 */
const SHOP: ReadonlyArray<ITextDraw> = [
  createTextDraw({ id: "Buy", name: "Buy", text: "BUY", position: { x: 60, y: 60 }, textSize: { x: 160, y: 24 }, letterSize: { x: 0.5, y: 2 }, useBox: true, boxColor: 0x1F7A45FF, shadow: 0, selectable: true }),
  createTextDraw({ id: "Sell", name: "Sell", text: "SELL", alignment: EAlignment.CENTER, position: { x: 400, y: 60 }, textSize: { x: 24, y: 100 }, letterSize: { x: 0.5, y: 2 }, shadow: 0, selectable: true }),
  createTextDraw({ id: "Mine", name: "Mine", text: "LD_TEST:white", font: EFont.SPRITE, position: { x: 260, y: 220 }, textSize: { x: 80, y: 60 }, color: 0x4060FFFF, scope: EScope.PLAYER, selectable: true }),
  createTextDraw({ id: "Under", name: "Under", text: "LD_TEST:white", font: EFont.SPRITE, position: { x: 200, y: 200 }, textSize: { x: 100, y: 60 }, color: 0x808080FF, selectable: true }),
  createTextDraw({ id: "Price", name: "Price", text: "$48,000", position: { x: 60, y: 320 }, letterSize: { x: 0.5, y: 2 }, shadow: 0 }),
];

/**
 * @description
 * Give the preview the color of these tests, and the screen its size
 *
 * @param page - The page the editor is on
 * @param textdraws - What the screen has
 * @returns A promise that settles once it has them
 */
async function prepare(page: Page, textdraws: ReadonlyArray<ITextDraw> = SHOP): Promise<void> {
  await page.evaluate(`window.__SATD__.view.getState().setScreen(${JSON.stringify(SCREEN)}); window.__SATD__.view.getState().setHoverColor(${HOVER})`);
  await setTextDraws(page, textdraws);
}

/**
 * @description
 * Open the preview with its shortcut
 *
 * @param page - The page the editor is on
 * @returns The preview
 */
async function openPreview(page: Page): Promise<Locator> {
  const preview = page.getByRole("dialog", { name: "Preview" });

  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(preview.getByRole("group", { name: "The game's screen" })).toBeVisible();
  await waitForDrawing(page);

  return preview;
}

/**
 * @description
 * Find where the screen shows in the window
 *
 * @param preview - The preview
 * @returns The rectangle, in CSS pixels
 */
async function findBoard(preview: Locator): Promise<IRect> {
  return (await preview.getByRole("group", { name: "The game's screen" }).boundingBox())!;
}

/**
 * @description
 * Put the pointer on a place of the screen
 *
 * @param page - The page the editor is on
 * @param preview - The preview
 * @param place - The place, in pixels of the game's screen, which is as large as it shows here
 * @returns A promise that settles once the screen shows what is pointed at
 */
async function pointAt(page: Page, preview: Locator, place: IPoint): Promise<void> {
  const board = await findBoard(preview);

  await page.mouse.move(board.x + place.x, board.y + place.y);
  await waitForDrawing(page);
}

/**
 * @description
 * Paint what the game would with the hover color in place of the color of some TextDraws
 *
 * @param pointed - The names of those
 * @returns A promise that settles with the pixels
 */
async function paintPointed(...pointed: ReadonlyArray<string>): Promise<Uint8Array> {
  return paintReference(SHOP.map(textdraw => pointed.includes(textdraw.name) ? { ...textdraw, color: HOVER } : textdraw), SCREEN);
}

test.describe("the preview", () => {
  test.use({ viewport: { width: 1100, height: 604 } });

  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openEditor(page);
  });

  test.describe("with the game's files", () => {
    test.use({ viewport: { width: 1100, height: 572 } });

    let game = "";

    test.beforeAll(async () => {
      game = await writeGameFolder();
    });

    test.afterAll(async () => {
      await removeFolder(game);
    });

    test("is the game's screen to the pixel, with the hover color in everything that is pointed at and in no box", async ({ page }) => {
      // Every picture of the window is held against the game pixel by pixel.
      test.slow();
      await playGame(page, game);
      await prepare(page);

      const preview = await openPreview(page);
      const board = await findBoard(preview);

      expect([board.width, board.height]).toEqual([SCREEN.width, SCREEN.height]);
      await expectPainted(page, board, await paintPointed());

      // The letters of a text and not its box, the tint of a sprite, and both of two that lie under the pointer.
      for (const [place, ...names] of [[{ x: 70, y: 65 }, "Buy"], [{ x: 210, y: 210 }, "Under"], [{ x: 280, y: 240 }, "Under", "Mine"]] as const) {
        await pointAt(page, preview, place);
        await expectPainted(page, board, await paintPointed(...names));
      }

      await pointAt(page, preview, { x: 80, y: 330 });
      await expectPainted(page, board, await paintPointed());
    });

    test("shows as in the game also when the canvas is in outline by choice, and leaves the canvas so", async ({ page }) => {
      await playGame(page, game);
      await prepare(page);
      await page.keyboard.press("Shift+O");

      const preview = await openPreview(page);

      await expectPainted(page, await findBoard(preview), await paintPointed());
      await expect(preview.getByRole("note")).toHaveCount(0);

      await page.keyboard.press("Escape");
      await expect(page.locator("[data-slot=view-status]")).toHaveText("Outline");
    });

    test("paints again however often it was opened, and so does the canvas", async ({ page }) => {
      // Every picture of the window is held against the game pixel by pixel.
      test.slow();
      await playGame(page, game);
      await prepare(page);

      for (let round = 0; round < 6; round++) {
        await openPreview(page);
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toHaveCount(0);
      }

      const preview = await openPreview(page);

      await expectPainted(page, await findBoard(preview), await paintPointed());
      await page.keyboard.press("Escape");
      await expect(page.locator("[data-slot=view-status]")).toHaveText(/^Game/);
    });
  });

  test("says what the script is told of a click, once the button is let go of, and copies it", async ({ page }) => {
    await prepare(page);

    const preview = await openPreview(page);

    await expect(preview.getByText("Point at something and click it.")).toBeVisible();
    await pointAt(page, preview, { x: 280, y: 240 });
    await page.mouse.down();
    await expect(preview.getByText("and is told")).toHaveCount(0);
    await page.mouse.up();

    // A player's own has a higher id than any global one, wherever it stands in the document.
    await expect(preview.getByText("OnPlayerClickPlayerTextDraw(playerid, PlayerText:Mine[playerid])")).toBeVisible();

    await pointAt(page, preview, { x: 400, y: 70 });
    await page.mouse.down();
    await page.mouse.up();
    await preview.getByRole("button", { name: "Copy the callback" }).click();
    await expect(toast(page, "Copied the callback")).toBeVisible();
    expect(await page.evaluate("navigator.clipboard.readText()")).toBe("OnPlayerClickTextDraw(playerid, Text:Sell)");

    await preview.getByRole("button", { name: "Copy the line that starts the selection" }).click();
    await expect.poll(async () => page.evaluate("navigator.clipboard.readText()")).toBe("SelectTextDraw(playerid, 0xFF00FFFF);");
  });

  test("reacts to nothing while the player does not select, and shows where each reacts once asked to", async ({ page }) => {
    await prepare(page, [...SHOP, createTextDraw({ id: "Flat", name: "Flat", text: "FLAT", position: { x: 60, y: 380 }, textSize: { x: 160, y: 0 }, selectable: true })]);

    const preview = await openPreview(page);

    await preview.getByText("Selecting", { exact: true }).click();
    await expect(preview.getByRole("switch", { name: "Selecting" })).toHaveAttribute("aria-checked", "false");
    await expect(preview.getByText("A player selects nothing until your script calls")).toBeVisible();

    await pointAt(page, preview, { x: 280, y: 240 });
    await page.mouse.down();
    await page.mouse.up();
    await expect(preview.getByText("and is told")).toHaveCount(0);

    await preview.getByRole("switch", { name: "Click areas" }).click();

    const board = await findBoard(preview);
    const areas = await preview.locator("[data-slot=play-area]").evaluateAll(all => all.map((area) => {
      const { x, y, width, height } = area.getBoundingClientRect();

      return [area.hasAttribute("data-dead"), x, y, width, height];
    }));

    // Text on the left: from its position to the right edge of its text size, and as high as that says.
    expect(areas).toContainEqual([false, board.x + 60, board.y + 60, 100, 24]);
    // The one whose text size is nothing high is a dashed line.
    expect(areas.filter(([isDead]) => isDead)).toHaveLength(1);
  });

  test("goes through everything that can be clicked with the Tab key, in the order of the screen, and clicks it with Enter", async ({ page }) => {
    await prepare(page);

    const preview = await openPreview(page);
    const stops: Array<string | null> = [];

    for (let press = 0; press < 4; press++) {
      await page.keyboard.press("Tab");
      stops.push(await page.evaluate("document.activeElement.getAttribute('aria-label')"));
    }

    expect(stops).toEqual(["Buy, BUY", "Sell, SELL", "Under, LD_TEST:white", "Mine, LD_TEST:white"]);

    // The one that another lies over is pointed at where a click names it.
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    await expect(preview.getByText("OnPlayerClickTextDraw(playerid, Text:Under)")).toBeVisible();
    await expect(page.locator("[data-slot=announcer]")).toContainText("The script is told OnPlayerClickTextDraw(playerid, Text:Under)");
  });

  test("has the HUD and the chat as over the canvas, switches them for both, and reacts under them as in the game", async ({ page }) => {
    await prepare(page, [
      createTextDraw({ id: "Talk", name: "Talk", text: "TALK", position: { x: 45, y: 60 }, textSize: { x: 200, y: 60 }, letterSize: { x: 0.5, y: 2 }, shadow: 0, selectable: true }),
      createTextDraw({ id: "Heal", name: "Heal", text: "LD_TEST:white", font: EFont.SPRITE, position: { x: 540, y: 60 }, textSize: { x: 80, y: 30 }, color: 0, selectable: true }),
    ]);
    await page.getByRole("switch", { name: "Health and armour" }).click();
    await page.getByRole("switch", { name: "Chat" }).click();

    const preview = await openPreview(page);
    const { rectangle } = layoutHealth(SCREEN, 100);
    const bar = { x: Math.round((rectangle.left + rectangle.right) / 2), y: Math.round((rectangle.top + rectangle.bottom) / 2) };
    const readRed = async (): Promise<number> => page.evaluate(`document.querySelector("[data-slot=play-board] canvas[data-layer=ground]").getContext("2d").getImageData(${bar.x}, ${bar.y}, 1, 1).data[0]`);
    const hasChat = async (): Promise<boolean> => page.evaluate(`document.querySelector("[data-slot=play-board] canvas[data-layer=client]").width === ${SCREEN.width}`);

    await expect.poll(readRed).toBeGreaterThan(150);
    await expect.poll(hasChat).toBe(true);
    await expect(preview.getByRole("switch", { name: "HUD" })).toBeChecked();
    await expect(preview.getByRole("switch", { name: "Chat" })).toBeChecked();

    // Neither takes the cursor away from what lies under it.
    for (const [place, name] of [[{ x: 60, y: 90 }, "Talk"], [bar, "Heal"]] as const) {
      await pointAt(page, preview, place);
      await page.mouse.down();
      await page.mouse.up();
      await expect(preview.getByText(`OnPlayerClickTextDraw(playerid, Text:${name})`)).toBeVisible();
    }

    await preview.getByRole("switch", { name: "HUD" }).click();
    await expect.poll(readRed).toBe(0);
    expect(await hasChat()).toBe(true);
    await preview.getByRole("switch", { name: "Chat" }).click();
    await expect.poll(hasChat).toBe(false);

    await preview.getByRole("switch", { name: "HUD" }).click();
    await expect.poll(readRed).toBeGreaterThan(150);
    await page.keyboard.press("Escape");
    await expect(preview).toHaveCount(0);
    await expect(page.getByRole("switch", { name: "Health and armour" })).toBeChecked();
    await expect(page.getByRole("switch", { name: "Map", exact: true })).not.toBeChecked();
    await expect(page.getByRole("switch", { name: "Chat" })).not.toBeChecked();
  });

  test("points under a finger, and clicks as it is lifted", async ({ page }) => {
    await prepare(page);

    const preview = await openPreview(page);
    const board = await findBoard(preview);
    const session = await page.context().newCDPSession(page);
    const isPointed = async (): Promise<boolean> => page.evaluate(`(() => {
      const { data } = document.querySelector("[data-slot=play-board] canvas[data-layer=lines]").getContext("2d").getImageData(60, 60, 100, 24);

      return Array.from({ length: data.length / 4 }, (_, index) => index * 4).some(index => data[index] > 200 && data[index + 1] < 90 && data[index + 2] > 200 && data[index + 3] > 200);
    })()`);

    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: board.x + 70, y: board.y + 70 }] });
    await expect.poll(isPointed).toBe(true);
    await expect(preview.getByText("and is told")).toHaveCount(0);

    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(preview.getByText("OnPlayerClickTextDraw(playerid, Text:Buy)")).toBeVisible();
    await expect.poll(isPointed).toBe(false);
  });

  test("leads back to just what was there: the camera, the selection, the panels and the focus", async ({ page }) => {
    await prepare(page);
    await layer(page, "Sell").click();
    await page.keyboard.press("ControlOrMeta+Equal");

    const read = async (): Promise<unknown> => page.evaluate(`({ focus: document.activeElement.outerHTML.slice(0, 200), settings: window.__SATD__.settings.getState().settings, steps: window.__SATD__.document.getState().history.past?.length })`);
    const before = [await readCamera(page), await readSelection(page), await read()];

    for (const leave of [
      async () => page.keyboard.press("Escape"),
      async () => page.keyboard.press("ControlOrMeta+Enter"),
      async () => page.getByRole("button", { name: "Back to editing" }).click(),
    ]) {
      const preview = await openPreview(page);

      await pointAt(page, preview, { x: 70, y: 65 });
      await page.mouse.down();
      await page.mouse.up();
      await expect(preview.getByText("and is told")).toBeVisible();
      await leave();
      await expect(preview).toHaveCount(0);
      expect([await readCamera(page), await readSelection(page), await read()]).toEqual(before);
    }
  });

  test("opens from a field with what was typed in it kept, and gives the field the keys again", async ({ page }) => {
    await prepare(page);
    await layer(page, "Sell").click();

    for (const [name, typed, shown] of [["Text", "SOLD", "SOLD"], ["Position X", "410", "410"], ["Color", "0x00FF00FF", "0x00FF00FF"]] as const) {
      await property(page, name).fill(typed);

      const preview = await openPreview(page);

      await page.keyboard.press("Escape");
      await expect(preview).toHaveCount(0);
      await expect(property(page, name)).toBeFocused();
      await expect(property(page, name)).toHaveValue(shown);
    }
  });

  test("opens at once from a field for a name or the zoom too, whose Enter ends the typing", async ({ page }) => {
    await prepare(page);

    const names = async (): Promise<Array<string>> => page.evaluate("window.__SATD__.document.getState().history.present.state.textdraws.map(textdraw => textdraw.name)");
    const goBack = async (): Promise<void> => {
      await openPreview(page);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Preview" })).toHaveCount(0);
    };

    await layer(page, "Sell").click();
    await page.keyboard.press("F2");
    await page.keyboard.type("Trade");
    await goBack();
    expect(await names()).toContain("Trade");
    await expect(page.getByRole("listbox", { name: "Layers" })).toBeFocused();

    await pickFromMenu(page, "Rename project");
    await page.keyboard.type("Shop");
    await goBack();
    await expect(onTab(page)).toHaveText("Shop");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();

    await property(page, "Name").fill("Swap");
    await goBack();
    expect(await names()).toContain("Swap");
    await expect(property(page, "Name")).toBeFocused();

    await page.getByRole("textbox", { name: "Zoom" }).fill("77");
    await goBack();
    await expect(page.getByRole("textbox", { name: "Zoom" })).toHaveValue("77%");
  });

  test("leaves a dialog that is open as it is, with what was typed in it", async ({ page }) => {
    await prepare(page);
    await page.keyboard.press("ControlOrMeta+i");

    const dialog = page.getByRole("dialog", { name: "Import from Pawn" });
    const code = dialog.getByRole("textbox", { name: "Pawn code" });

    await code.fill("new Text:Kept;");
    await dialog.getByRole("button", { name: "Close" }).focus();
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByRole("dialog", { name: "Preview" })).toHaveCount(0);
    await expect(code).toContainText("new Text:Kept;");
  });

  test("keeps a hover color that is typed as its shortcut closes it, and comes back with it from what lies over it", async ({ page }) => {
    await prepare(page);

    const preview = await openPreview(page);
    const field = preview.getByRole("textbox", { name: "Hover color" });

    await field.fill("#00ff00");
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(preview).toHaveCount(0);

    await openPreview(page);
    await expect(field).toHaveValue("0x00FF00FF");

    await page.keyboard.press("ControlOrMeta+k");
    await expect(page.getByRole("dialog", { name: "Command menu" })).toBeVisible();
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByRole("dialog", { name: "Command menu" })).toHaveCount(0);
    await expect(preview.getByRole("group", { name: "The game's screen" })).toBeVisible();
  });

  test("has nothing in its bar over anything else at any width", async ({ page }) => {
    await prepare(page);

    const preview = await openPreview(page);

    for (const width of [1440, 1024, 900, 860, 780, 640, 360]) {
      await page.setViewportSize({ width, height: 700 });

      const [title, switches, back] = await Promise.all([
        preview.getByText(`${SCREEN.width} × ${SCREEN.height}`).boundingBox(),
        preview.locator("[data-slot=play-switches]").boundingBox(),
        preview.getByRole("button", { name: "Back to editing" }).boundingBox(),
      ]);
      const isApart = (first: IRect, second: IRect): boolean => first.x + first.width <= second.x || second.x + second.width <= first.x || first.y + first.height <= second.y || second.y + second.height <= first.y;

      expect([isApart(title!, switches!), isApart(switches!, back!), isApart(title!, back!)], `at ${width}`).toEqual([true, true, true]);
      expect(back!.x + back!.width).toBeLessThanOrEqual(width);
    }
  });

  test("says that it is in outline without the game's files, and goes on after they were looked for", async ({ page }) => {
    await prepare(page);

    const preview = await openPreview(page);

    await expect(preview.getByRole("note")).toContainText("Shown in outline.");
    await preview.getByRole("button", { name: "Game files" }).click();
    await expect(page.getByRole("dialog", { name: "Settings" }).getByRole("heading", { name: "Game files", level: 2 })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Settings" })).toHaveCount(0);
    await expect(preview.getByRole("group", { name: "The game's screen" })).toBeVisible();
  });

  test("says once that nothing can be clicked, and where that is switched on", async ({ page }) => {
    await prepare(page, SHOP.map(textdraw => ({ ...textdraw, selectable: false })));

    const preview = await openPreview(page);

    await expect(preview.getByText(/^Nothing on this screen can be clicked\./)).toHaveCount(1);
    await expect(preview.locator("[data-zone]")).toHaveCount(0);
  });

  test("leaves out what is hidden in the editor, as the exported picture does", async ({ page }) => {
    await prepare(page);
    await page.evaluate("window.__SATD__.document.getState().setHidden(['Mine'], true)");

    const preview = await openPreview(page);

    await pointAt(page, preview, { x: 280, y: 240 });
    await page.mouse.down();
    await page.mouse.up();
    await expect(preview.getByText("OnPlayerClickTextDraw(playerid, Text:Under)")).toBeVisible();
  });

  test("draws the same after everything was pointed at as before, and never changes the page while the pointer moves", async ({ page }) => {
    await prepare(page);

    const preview = await openPreview(page);
    // How far any pixel is from what it was. A line that is drawn by itself can be smoothed otherwise than one among many, by a few shades.
    const compare = async (): Promise<number> => page.evaluate<number>(`(() => {
      const data = window.lines.getContext("2d").getImageData(0, 0, window.lines.width, window.lines.height).data;

      return data.reduce((most, value, index) => Math.max(most, Math.abs(value - window.before[index])), 0);
    })()`);

    await page.evaluate("window.lines = document.querySelector('[data-slot=play-board] canvas[data-layer=lines]'); window.before = window.lines.getContext('2d').getImageData(0, 0, window.lines.width, window.lines.height).data");
    // What follows from the screen being filled is over by then, however fast that went: the saving, and what a screen reader is told after a moment.
    await waitUntilStill(page);
    await page.evaluate("window.changes = []; new MutationObserver(list => { window.changes.push(...list.map(({ type, target }) => type + ': ' + target.textContent)); }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true })");

    for (const place of [{ x: 70, y: 65 }, { x: 280, y: 240 }, { x: 210, y: 210 }, { x: 400, y: 70 }, { x: 330, y: 270 }]) {
      await pointAt(page, preview, place);
      expect(await compare()).toBeGreaterThan(100);
    }

    await pointAt(page, preview, { x: 500, y: 400 });
    expect(await compare()).toBeLessThan(16);
    expect(await page.evaluate("window.changes")).toEqual([]);
  });

  test("keeps the hover color with the project and in its file, and sets it from the command menu over the preview", async ({ page }) => {
    await withoutFilePickers(page);
    await openEditor(page);
    await prepare(page);

    const preview = await openPreview(page);
    const field = preview.getByRole("textbox", { name: "Hover color" });

    await field.fill("#00ff00");
    await field.press("Enter");
    await expect(preview.getByText("SelectTextDraw(playerid, 0x00FF00FF);")).toBeVisible();
    await waitUntilSaved(page);
    await page.reload();
    await expect(page.getByRole("application", { name: "Canvas" })).toBeVisible();

    await openPreview(page);
    await expect(field).toHaveValue("0x00FF00FF");
    await command(page, "hover color", /^Hover color/);
    await page.keyboard.type("#0000ff");
    await page.keyboard.press("Enter");
    await expect(field).toHaveValue("0x0000FFFF");
    await page.keyboard.press("Escape");

    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);

    expect(JSON.parse(await readFile(await download.path(), "utf8"))).toMatchObject({ editor: { hoverColor: 0x0000FFFF } });
  });

  test("leaves the keys to the command menu that is opened right after it was closed", async ({ page }) => {
    await prepare(page);
    await page.getByRole("switch", { name: "Rulers" }).click();
    await openPreview(page);
    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+k");
    await expect(page.getByRole("dialog", { name: "Preview" })).toHaveCount(0);
    await page.keyboard.type("grid");
    await expect(page.locator("[data-command-menu]").getByRole("combobox")).toHaveValue("grid");
  });

  test("opens from the top bar, whose button has the focus again, from the view menu and from the command menu, and is dark in the light look as well", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });

    const button = page.getByRole("banner").getByRole("button", { name: "Preview", exact: true });

    await button.click();
    await expect(page.getByRole("group", { name: "The game's screen" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
    await pickFromMenu(page, /^Preview/, "View");

    const preview = page.getByRole("dialog", { name: "Preview" });

    await expect(preview).toBeVisible();
    await expect(preview).toHaveCSS("background-color", "rgb(11, 15, 24)");
    await expect(preview.getByText("Preview", { exact: true }).last()).toHaveCSS("color", "rgb(232, 235, 245)");
    await preview.getByRole("button", { name: "Back to editing" }).click();
    await expect(preview).toHaveCount(0);
    await expect(page.getByRole("banner").getByRole("button", { name: "View", exact: true })).toBeFocused();

    await page.getByRole("application", { name: "Canvas" }).focus();
    await command(page, "preview", /^Preview, View/);
    await expect(preview.getByRole("group", { name: "The game's screen" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(preview).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });
});
