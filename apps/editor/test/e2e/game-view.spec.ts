import type { Page } from "@playwright/test";
import type { ITextDraw } from "@satd/model";
import type { IRect } from "@satd/viewport";

import { writeFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { findGameFolder, loadFontData, loadTextures } from "@satd/game";
import { buildDisplayList } from "@satd/layout";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { createSurface, paintDisplayList, toPlainPixels } from "@satd/raster";

import { buildGameFiles } from "../../src/test/game.ts";
import { addTextDraw, readSteps, readTextDraws } from "./helpers/document.helper.ts";
import { buildPng, GAME_FOLDER, gameCanvas, giveFolder, playGame, readShown, removeFolder, viewStatus, writeGameFolder } from "./helpers/game.helper.ts";
import { findScreen, readPixels } from "./helpers/pixels.helper.ts";
import { closeSettings, openEditor, shortcut, waitUntilSaved } from "./helpers/project.helper.ts";
import { readStage } from "./helpers/stores.helper.ts";



const SCREEN = { width: 640, height: 448 };

/**
 * @description
 * A screen of TextDraws that draws on everything the game view paints: a box, text in each of the four fonts
 * with its shadow or its outline, colors changed by a token, and sprites that are solid, see-through and tinted
 */
const TEXTDRAWS: ReadonlyArray<ITextDraw> = [
  createTextDraw({ id: "box", name: "Box", text: "_", useBox: true, boxColor: 0x203060C0, position: { x: 40, y: 40 }, textSize: { x: 300, y: 0 }, letterSize: { x: 0.5, y: 14 } }),
  createTextDraw({ id: "f0", name: "Font0", text: "Vice ~r~city~w~ nights", font: EFont.GOTHIC, position: { x: 50, y: 50 }, letterSize: { x: 0.7, y: 2.6 }, color: 0xFFFFFFFF, shadow: 2 }),
  createTextDraw({ id: "f1", name: "Font1", text: "A longer line of text that wraps at the text size it is given", font: EFont.SUBTITLES, position: { x: 50, y: 90 }, textSize: { x: 290, y: 0 }, letterSize: { x: 0.32, y: 1.5 }, color: 0xE1E1E1FF, shadow: 1 }),
  createTextDraw({ id: "f2", name: "Font2", text: "MENU ITEM", font: EFont.MENU, alignment: EAlignment.CENTER, position: { x: 190, y: 130 }, textSize: { x: 0, y: 260 }, letterSize: { x: 0.5, y: 2 }, color: 0xF0C040FF, outline: 1, shadow: 0 }),
  createTextDraw({ id: "f3", name: "Font3", text: "$1,250,000", font: EFont.PRICEDOWN, alignment: EAlignment.RIGHT, position: { x: 330, y: 160 }, letterSize: { x: 0.6, y: 2.2 }, color: 0x36A82CFF, outline: 2, backgroundColor: 0x000000FF }),
  createTextDraw({ id: "s0", name: "Disc", text: "hud:radardisc", font: EFont.SPRITE, position: { x: 400, y: 60 }, textSize: { x: 64, y: 64 }, color: 0xFFFFFFFF }),
  createTextDraw({ id: "s1", name: "Chit", text: "LD_TEST:chit", font: EFont.SPRITE, position: { x: 480, y: 60 }, textSize: { x: 48, y: 48 }, color: 0xFFFFFFC0 }),
  createTextDraw({ id: "s2", name: "Glow", text: "ld_test:glow", font: EFont.SPRITE, position: { x: 400, y: 140 }, textSize: { x: 80, y: 40 }, color: 0xFFFFFFFF }),
  createTextDraw({ id: "s3", name: "Tint", text: "LD_TEST:white", font: EFont.SPRITE, position: { x: 500, y: 130 }, textSize: { x: 60, y: 60 }, color: 0x736FEE80 }),
  createTextDraw({ id: "f4", name: "Over", text: "Over a sprite", font: EFont.SUBTITLES, position: { x: 404, y: 150 }, letterSize: { x: 0.3, y: 1.4 }, color: 0xFFFFFFFF, outline: 1 }),
];

let game = "";

/**
 * @description
 * Lay a document out on the screen of the tests and show it at 100%, where a pixel of the game's screen is a pixel of the window
 *
 * @param page - The page the editor is on
 * @param textdraws - The TextDraws of the document
 * @returns Where the game's screen is in the window, in CSS pixels
 */
async function show(page: Page, textdraws: ReadonlyArray<ITextDraw>): Promise<IRect> {
  await page.evaluate(`(() => {
    window.__SATD__.view.getState().setScreen(${JSON.stringify(SCREEN)});
    window.__SATD__.document.getState().change("Fill", document => ({ ...document, textdraws: ${JSON.stringify(textdraws)} }));
  })()`);

  await page.keyboard.press("ControlOrMeta+0");
  await expect(page.getByTitle("Zoom")).toHaveText("100%");

  // Nothing is over the stage: the pointer is on the top bar, so no TextDraw is framed.
  await page.mouse.move(8, 8);

  const stage = await readStage(page);
  const board = await findScreen(page, { x: Math.round(stage.width / 2), y: Math.round(stage.height / 2) });

  return { x: stage.x + board.x, y: stage.y + board.y, width: board.width, height: board.height };
}

/**
 * @description
 * Paint a document the way @satd/raster does, from the game files the tests build: the same files the editor was given
 *
 * @param textdraws - The TextDraws of the document
 * @returns The red, green, blue and alpha of each pixel of the screen, row after row, painted over black
 */
async function paintExpected(textdraws: ReadonlyArray<ITextDraw>): Promise<Uint8Array> {
  const folder = findGameFolder([...buildGameFiles()].map(([path, bytes]) => ({
    path: `${GAME_FOLDER}/${path}`,
    size: bytes.length,
    read: async (offset: number = 0, length: number = bytes.length - offset) => bytes.subarray(offset, offset + length),
  })));
  const { data } = await loadFontData(folder);

  if (data === null) {
    throw new Error("The game files of the tests hold no widths");
  }

  const list = buildDisplayList(textdraws, data, SCREEN);
  const { textures } = await loadTextures(folder, list);
  const [failed, surface] = createSurface(SCREEN.width, SCREEN.height, 0x000000FF);

  if (failed !== null) {
    throw failed;
  }

  const [unpainted, painting] = paintDisplayList(surface, list, textures);

  if (unpainted !== null) {
    throw unpainted;
  }

  const [unread, pixels] = toPlainPixels(painting.surface);

  if (unread !== null) {
    throw unread;
  }

  // Every command of the list was painted, so the comparison is of the whole screen.
  expect(painting.skipped).toEqual([]);

  return pixels;
}

/**
 * @description
 * Wait for the window to show the game's screen as @satd/raster painted it. The textures arrive a moment after
 * the document asks for them, and the screen is painted again then, so the window is read until it shows them.
 * The graphics card blends in floats where the raster blends in whole numbers: a channel may round the other way,
 * by one, and seldom.
 *
 * @param page - The page the editor is on
 * @param clip - Where the game's screen is in the window, in CSS pixels
 * @param expected - The pixels of the screen as the raster painted them
 * @returns A promise that settles once the window shows the screen as expected
 */
async function expectPainted(page: Page, clip: IRect, expected: Uint8Array): Promise<void> {
  await expect(async () => {
    const shown = await readShown(page, clip);
    let differing = 0;
    let most = 0;

    for (let index = 0; index < expected.length; index++) {
      const off = Math.abs((shown[index] ?? 0) - (expected[index] ?? 0));

      differing += off > 0 ? 1 : 0;
      most = Math.max(most, off);
    }

    expect(shown).toHaveLength(expected.length);
    expect(most, `${differing} of ${expected.length} channels differ, by ${most} at most`).toBeLessThanOrEqual(1);
    expect(differing / expected.length, `${differing} of ${expected.length} channels differ`).toBeLessThanOrEqual(0.002);
  }).toPass({ timeout: 15_000 });
}

test.describe("the game view", () => {
  test.beforeAll(async () => {
    game = await writeGameFolder();
  });

  test.afterAll(async () => {
    await removeFolder(game);
  });

  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("paints the same pixels as @satd/raster does from the same display list and the same files", async ({ page }) => {
    await playGame(page, game);

    const clip = await show(page, TEXTDRAWS);
    const expected = await paintExpected(TEXTDRAWS);

    expect(clip.width).toBe(SCREEN.width);
    expect(clip.height).toBe(SCREEN.height);

    await expectPainted(page, clip, expected);

    // The picture is of something: the screen is not left black.
    expect(expected.some((value, index) => index % 4 !== 3 && value > 0)).toBe(true);
  });

  test("draws in outline while the browser has taken the graphics context away, and paints again once it is back", async ({ page }) => {
    await playGame(page, game);

    const clip = await show(page, TEXTDRAWS);
    const expected = await paintExpected(TEXTDRAWS);
    const stage = await readStage(page);
    const texts = { x: clip.x - stage.x + 40, y: clip.y - stage.y + 40, width: 300, height: 140 };

    await expectPainted(page, clip, expected);

    // The browser is asked to take the context away, as it does when the graphics card is reset or too many pages draw.
    await page.evaluate(`(() => {
      window.__lose = document.querySelector('canvas[data-layer="game"]').getContext("webgl2").getExtension("WEBGL_lose_context");
      window.__lose.loseContext();
    })()`);

    await expect(gameCanvas(page)).toBeHidden();
    await expect(viewStatus(page)).toHaveText("Outline · graphics lost");
    await expect.poll(async () => (await readPixels(page, "content", texts)).some((value, index) => index % 4 !== 3 && value > 0)).toBe(true);

    await page.evaluate("window.__lose.restoreContext()");

    await expect(gameCanvas(page)).toBeVisible();
    await expect(viewStatus(page)).toHaveText("Game · modified fonts");
    await expectPainted(page, clip, expected);
  });

  test("is switched with the outline view from the View menu and by the shortcut", async ({ page }) => {
    await playGame(page, game);

    const clip = await show(page, TEXTDRAWS);
    const stage = await readStage(page);

    // Where the box and the texts of the screen are, in pixels of the canvases of the stage.
    const texts = { x: clip.x - stage.x + 40, y: clip.y - stage.y + 40, width: 300, height: 140 };

    await page.getByRole("button", { name: "View", exact: true }).click();

    const menu = page.getByRole("menu");

    await expect(menu.getByRole("menuitemradio", { name: "Game" })).toHaveAttribute("aria-checked", "true");
    await expect(menu.getByRole("menuitemradio", { name: /^Outline/ })).toContainText(shortcut("Shift+O", "⇧O"));

    await menu.getByRole("menuitemradio", { name: /^Outline/ }).click();
    await page.keyboard.press("Escape");

    await expect(viewStatus(page)).toHaveText("Outline");
    await expect(gameCanvas(page)).toBeHidden();
    await expect(page.getByRole("note", { name: "Outline view" })).toHaveCount(0);

    // The outline view draws what the layout gives on the content canvas, where the game view leaves the screen as it is.
    const outlined = await readPixels(page, "content", texts);

    expect(outlined.some((value, index) => index % 4 !== 3 && value > 0)).toBe(true);

    await page.keyboard.press("Shift+O");

    await expect(viewStatus(page)).toHaveText("Game · modified fonts");
    await expect(gameCanvas(page)).toBeVisible();

    const painted = await readPixels(page, "content", texts);

    expect(painted.every((value, index) => index % 4 === 3 || value === 0)).toBe(true);
  });

  test("is off while no files are known, and the View menu says what it is missing", async ({ page }) => {
    await page.getByRole("button", { name: "View", exact: true }).click();

    const menu = page.getByRole("menu");

    await expect(menu.getByRole("menuitemradio", { name: /^Outline/ })).toHaveAttribute("aria-checked", "true");
    await expect(menu.getByRole("menuitemradio", { name: "Game" })).toBeDisabled();

    await menu.getByRole("menuitem", { name: "Game files" }).click();

    await expect(page.getByRole("dialog", { name: "Settings" }).getByRole("heading", { name: "Game files", level: 2 })).toBeVisible();
  });

  test("is off in a browser that gives no WebGL2, which the stage says once and the View menu goes on saying", async ({ page }) => {
    // The page is opened anew in a browser whose canvases hand out no WebGL2 context, as one with no graphics card to draw with does.
    await page.addInitScript(`(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;

      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind === "webgl2" ? null : getContext.call(this, kind, ...rest);
      };
    })()`);
    await page.reload();
    await giveFolder(page, game);
    await closeSettings(page);

    const notice = page.getByRole("note", { name: "Outline view" });

    await expect(viewStatus(page)).toHaveText("Outline · no WebGL2");
    await expect(gameCanvas(page)).toBeHidden();
    await expect(notice).toContainText("This browser gives no WebGL2");
    await expect(notice.getByRole("button", { name: "Game files" })).toHaveCount(0);

    await notice.getByRole("button", { name: "Dismiss" }).click();
    await expect(notice).toHaveCount(0);

    await page.getByRole("button", { name: "View", exact: true }).click();
    await expect(page.getByRole("menu").getByRole("menuitemradio", { name: "Game" })).toBeDisabled();
    await expect(page.getByRole("menu").getByText("This browser gives no WebGL2")).toBeVisible();
  });

  test("outlines what the game's files have no texture for, over what it painted", async ({ page }) => {
    await playGame(page, game);

    const clip = await show(page, [createTextDraw({ id: "m", name: "Missing", text: "ld_none:nothing", font: EFont.SPRITE, position: { x: 100, y: 100 }, textSize: { x: 120, y: 80 } })]);
    const stage = await readStage(page);

    // The game is asked for the texture, and says it has none: the sprite is then drawn as its rectangle, on the overlay.
    await expect.poll(async () => {
      const overlay = await readPixels(page, "overlay", { x: clip.x - stage.x + 100, y: clip.y - stage.y + 100, width: 120, height: 80 });

      return overlay.some((value, index) => index % 4 === 3 && value > 0);
    }).toBe(true);
  });

  test.describe("what is behind the TextDraws", () => {
    /**
     * @description
     * Read one pixel of the game's screen as the content canvas holds it
     *
     * @param page - The page the editor is on
     * @param board - Where the screen is on the canvas, in pixels of the canvas
     * @param x - How far from the left of the screen the pixel is
     * @param y - How far from the top of the screen the pixel is
     * @returns The red, the green and the blue of the pixel
     */
    async function pixel(page: Page, board: IRect, x: number, y: number): Promise<Array<number>> {
      return (await readPixels(page, "content", { x: board.x + x, y: board.y + y, width: 1, height: 1 })).slice(0, 3);
    }

    /**
     * @description
     * Choose what the screen shows from the properties of the document
     *
     * @param page - The page the editor is on
     * @param name - What the choice is called
     * @returns A promise that settles once the choice shows as made
     */
    async function choose(page: Page, name: string): Promise<void> {
      const select = page.getByRole("complementary", { name: "Properties" }).getByRole("combobox", { name: "Background" });

      await select.click();
      await page.getByRole("option", { name }).click();
      await expect(select).toHaveText(name);
    }

    test("is black, a color or a checkerboard, as the project says, and stays with the project", async ({ page }) => {
      const panel = page.getByRole("complementary", { name: "Properties" });
      const stage = await readStage(page);
      const board = await findScreen(page, { x: Math.round(stage.width / 2), y: Math.round(stage.height / 2) });

      await expect(panel.getByRole("combobox", { name: "Background" })).toHaveText("Black");
      expect(await pixel(page, board, 10, 10)).toEqual([0, 0, 0]);

      await choose(page, "Color");
      await panel.getByRole("textbox", { name: "Background color" }).fill("2A5580");
      await page.keyboard.press("Enter");
      await expect(panel.getByRole("textbox", { name: "Background color" })).toHaveValue("0x2A5580FF");
      expect(await pixel(page, board, 10, 10)).toEqual([0x2A, 0x55, 0x80]);

      // The squares of the checkerboard are eight pixels wide, and every other one is of the other shade.
      await choose(page, "Checkerboard");

      const [first, second, third] = [await pixel(page, board, 2, 2), await pixel(page, board, 10, 2), await pixel(page, board, 10, 10)];

      expect(first).not.toEqual(second);
      expect(third).toEqual(first);
      expect(first).not.toEqual([0, 0, 0]);

      // It is the project's: it is there again on the next visit, with the color it kept.
      await waitUntilSaved(page);
      await page.reload();
      await expect(panel.getByRole("combobox", { name: "Background" })).toHaveText("Checkerboard");
      expect(await pixel(page, await findCheckered(page), 2, 2)).toEqual(first);

      await choose(page, "Color");
      await expect(panel.getByRole("textbox", { name: "Background color" })).toHaveValue("0x2A5580FF");
    });

    /**
     * @description
     * Find where the game's screen is on the content canvas while it shows no black: where the fit puts it for the stage as it is
     *
     * @param page - The page the editor is on
     * @returns Where the screen is on the canvas, in pixels of the canvas
     */
    async function findCheckered(page: Page): Promise<IRect> {
      const [camera, screen] = await Promise.all([
        page.evaluate<{ x: number; y: number; zoom: number }>("window.__SATD__.view.getState().camera"),
        page.evaluate<{ width: number; height: number }>("window.__SATD__.view.getState().screen"),
      ]);

      return { x: Math.round(-camera.x * camera.zoom), y: Math.round(-camera.y * camera.zoom), width: Math.round(screen.width * camera.zoom), height: Math.round(screen.height * camera.zoom) };
    }

    test("is a picture of the user's own, stretched over the screen, which stays in the browser with the project", async ({ page }, info) => {
      const panel = page.getByRole("complementary", { name: "Properties" });
      const path = info.outputPath("server.png");
      const colors = [[200, 30, 30, 255], [30, 200, 30, 255], [30, 30, 200, 255], [220, 220, 40, 255]] as const;

      // A picture of four squares, one a corner: none of it is the game's, and each shows where it lands on the screen.
      await writeFile(path, buildPng(64, 64, (x, y) => colors[(y < 32 ? 0 : 2) + (x < 32 ? 0 : 1)] ?? colors[0]));

      await choose(page, "Picture");
      await expect(panel.locator("[data-slot=background-picture]")).toHaveText("None");

      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), panel.getByRole("button", { name: "Choose" }).click()]);

      await chooser.setFiles(path);
      await expect(panel.locator("[data-slot=background-picture]")).toHaveText("server.png");

      const board = await findCheckered(page);
      const corners = (): Promise<Array<Array<number>>> => Promise.all([
        pixel(page, board, Math.round(board.width / 4), Math.round(board.height / 4)),
        pixel(page, board, Math.round(board.width * 3 / 4), Math.round(board.height / 4)),
        pixel(page, board, Math.round(board.width / 4), Math.round(board.height * 3 / 4)),
        pixel(page, board, Math.round(board.width * 3 / 4), Math.round(board.height * 3 / 4)),
      ]);

      expect(await corners()).toEqual(colors.map(color => color.slice(0, 3)));

      // The picture is kept beside the project, in this browser: the next visit shows it without asking for it.
      await waitUntilSaved(page);
      await page.reload();
      await expect(panel.locator("[data-slot=background-picture]")).toHaveText("server.png");
      expect(await corners()).toEqual(colors.map(color => color.slice(0, 3)));
    });

    test("is what the game view paints over: a color under the TextDraws, exactly", async ({ page }) => {
      await playGame(page, game);

      const clip = await show(page, [createTextDraw({ id: "t", name: "Tint", text: "LD_TEST:white", font: EFont.SPRITE, position: { x: 100, y: 100 }, textSize: { x: 100, y: 100 }, color: 0xFFFFFF80 })]);

      await choose(page, "Color");
      await page.getByRole("complementary", { name: "Properties" }).getByRole("textbox", { name: "Background color" }).fill("0x204060FF");
      await page.keyboard.press("Enter");
      await page.mouse.move(8, 8);

      // Beside the sprite the screen is the color. Under it, the half see-through white is blended over the color.
      await expect(async () => {
        const shown = await readShown(page, { x: clip.x, y: clip.y + 150, width: 200, height: 1 });

        expect(shown.slice(0, 3)).toEqual([0x20, 0x40, 0x60]);
        expect(shown.slice(150 * 4, 150 * 4 + 3)).toEqual([0x90, 0xA0, 0xB0]);
      }).toPass({ timeout: 15_000 });
    });
  });

  test.describe("the sprite picker", () => {
    test("offers the textures of the game's libraries to a sprite, with pictures and sizes, searched, and gives it the one picked", async ({ page }) => {
      await playGame(page, game);
      await addTextDraw(page, "Sprite");

      const panel = page.getByRole("complementary", { name: "Properties" });
      const steps = await readSteps(page);

      await panel.getByRole("button", { name: "Pick a sprite" }).click();

      const dialog = page.getByRole("dialog", { name: "Pick a sprite" });
      const libraries = dialog.getByRole("navigation", { name: "Libraries" });

      // Every dictionary the game keeps sprites in is offered, under the name the game knows it by.
      await expect(libraries.getByRole("button")).toHaveText([/^fonts/, /^hud/, /^LD_TEST/, /^ps2btns/]);

      await libraries.getByRole("button", { name: /^LD_TEST/ }).click();
      await expect(dialog.locator("[data-slot=sprite-tile]")).toHaveText(["white8 × 8", "chit32 × 32", "glow16 × 16"]);

      // Each tile draws the picture of its texture, small: its canvas is given the size of the picture once it has arrived.
      await expect.poll(() => page.evaluate<Array<number>>("[...document.querySelectorAll('[data-slot=sprite-tile] canvas')].map(canvas => canvas.width)")).toEqual([8, 32, 16]);

      // A search looks in every library.
      await dialog.getByRole("searchbox", { name: "Search sprites" }).fill("radar");
      await expect(libraries.getByRole("button")).toHaveText([/^hud\s*2$/]);
      await expect(dialog.locator("[data-slot=sprite-tile]")).toHaveText(["radardisc16 × 16", "radar_centre8 × 8"]);

      await dialog.getByRole("searchbox", { name: "Search sprites" }).fill("chit");
      await dialog.getByRole("button", { name: "LD_TEST:chit, 32 × 32" }).click();

      await expect(dialog).toBeHidden();
      await expect(panel.getByRole("textbox", { name: "Text", exact: true })).toHaveValue("LD_TEST:chit");
      expect((await readTextDraws(page))[0]?.text).toBe("LD_TEST:chit");
      expect(await readSteps(page)).toBe(steps + 1);

      // It opens on the library the sprite names now, with its texture marked.
      await panel.getByRole("button", { name: "Pick a sprite" }).click();
      await expect(dialog.getByRole("button", { name: "LD_TEST:chit, 32 × 32" })).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();

      // Typing the name by hand still works.
      await panel.getByRole("textbox", { name: "Text", exact: true }).fill("hud:radardisc");
      expect((await readTextDraws(page))[0]?.text).toBe("hud:radardisc");
    });

    test("is not offered while no files are known, when the name is typed", async ({ page }) => {
      await addTextDraw(page, "Sprite");

      const panel = page.getByRole("complementary", { name: "Properties" });

      await expect(panel.getByRole("textbox", { name: "Text", exact: true })).toBeVisible();
      await expect(panel.getByRole("button", { name: "Pick a sprite" })).toHaveCount(0);
    });
  });

  test("counts the texture slots the screen takes of the game's, which a hidden sprite takes none of", async ({ page }) => {
    const panel = page.getByRole("complementary", { name: "Properties" });

    await addTextDraw(page, "Sprite");
    await addTextDraw(page, "Model preview");
    await addTextDraw(page, "Text");
    await page.keyboard.press("Escape");

    await expect(panel.locator("[data-slot=property-row]").filter({ hasText: "Texture slots" })).toContainText("2 / 200");

    await page.evaluate("window.__SATD__.document.getState().setHidden([window.__SATD__.document.getState().history.present.state.textdraws[0].id], true)");

    await expect(panel.locator("[data-slot=property-row]").filter({ hasText: "Texture slots" })).toContainText("1 / 200");
  });
});
