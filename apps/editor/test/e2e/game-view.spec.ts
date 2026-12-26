import type { Page } from "@playwright/test";
import type { IRect } from "@satd/viewport";

import { writeFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { createTextDraw, EFont } from "@satd/model";

import { addTextDraw, readSteps, readTextDraws } from "./helpers/document.helper.ts";
import { buildPng, gameCanvas, giveFolder, playGame, readShown, removeFolder, viewStatus, writeGameFolder } from "./helpers/game.helper.ts";
import { expectPainted, SCREEN, show } from "./helpers/paint.helper.ts";
import { findScreen, readPixels } from "./helpers/pixels.helper.ts";
import { closeSettings, openEditor, shortcut, waitUntilSaved } from "./helpers/project.helper.ts";
import { EVERYTHING, paintReference } from "./helpers/reference.helper.ts";
import { readStage } from "./helpers/stores.helper.ts";



let game = "";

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

    const clip = await show(page, EVERYTHING);
    const expected = await paintReference(EVERYTHING, SCREEN);

    expect(clip.width).toBe(SCREEN.width);
    expect(clip.height).toBe(SCREEN.height);

    await expectPainted(page, clip, expected);

    // The picture is of something: the screen is not left black.
    expect(expected.some((value, index) => index % 4 !== 3 && value > 0)).toBe(true);
  });

  test("draws in outline while the browser has taken the graphics context away, and paints again once it is back", async ({ page }) => {
    await playGame(page, game);

    const clip = await show(page, EVERYTHING);
    const expected = await paintReference(EVERYTHING, SCREEN);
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

    const clip = await show(page, EVERYTHING);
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

    test("is black, white, a color or a checkerboard, as the project says, and stays with the project", async ({ page }) => {
      const panel = page.getByRole("complementary", { name: "Properties" });
      const stage = await readStage(page);
      const board = await findScreen(page, { x: Math.round(stage.width / 2), y: Math.round(stage.height / 2) });

      await expect(panel.getByRole("combobox", { name: "Background" })).toHaveText("Black");
      expect(await pixel(page, board, 10, 10)).toEqual([0, 0, 0]);

      await choose(page, "White");
      expect(await pixel(page, board, 10, 10)).toEqual([255, 255, 255]);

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

      // Every dictionary the game keeps sprites in is offered, under the name the game knows it by, after the weapon icons.
      await expect(libraries.getByRole("button")).toHaveText([/^Weapon icons/, /^fonts/, /^hud/, /^LD_TEST/, /^ps2btns/]);

      await libraries.getByRole("button", { name: /^LD_TEST/ }).click();
      await expect(dialog.locator("[data-slot=sprite-tile]")).toHaveText(["white 8 × 8", "chit 32 × 32", "glow 16 × 16"]);

      // Each tile draws the picture of its texture, small: its canvas is given the size of the picture once it has arrived.
      await expect.poll(() => page.evaluate<Array<number>>("[...document.querySelectorAll('[data-slot=sprite-tile] canvas')].map(canvas => canvas.width)")).toEqual([8, 32, 16]);

      // A search looks in every library.
      await dialog.getByRole("searchbox", { name: "Search sprites" }).fill("radar");
      await expect(libraries.getByRole("button")).toHaveText([/^hud\s*2$/]);
      await expect(dialog.locator("[data-slot=sprite-tile]")).toHaveText(["radardisc 16 × 16", "radar_centre 8 × 8"]);

      await dialog.getByRole("searchbox", { name: "Search sprites" }).fill("chit");
      await dialog.getByRole("button", { name: "LD_TEST:chit 32 × 32" }).click();

      await expect(dialog).toBeHidden();
      await expect(panel.getByRole("textbox", { name: "Picture, texture", exact: true })).toHaveValue("LD_TEST:chit");
      expect((await readTextDraws(page))[0]?.text).toBe("LD_TEST:chit");
      expect(await readSteps(page)).toBe(steps + 1);

      // It opens on the library the sprite names now, with its texture marked.
      await panel.getByRole("button", { name: "Pick a sprite" }).click();
      await expect(dialog.getByRole("button", { name: "LD_TEST:chit 32 × 32" })).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();

      // Typing the name by hand still works.
      await panel.getByRole("textbox", { name: "Picture, texture", exact: true }).fill("hud:radardisc");
      expect((await readTextDraws(page))[0]?.text).toBe("hud:radardisc");
    });

    test("is not offered while no files are known, when the name is typed", async ({ page }) => {
      await addTextDraw(page, "Sprite");

      const panel = page.getByRole("complementary", { name: "Properties" });

      await expect(panel.getByRole("textbox", { name: "Picture, texture", exact: true })).toBeVisible();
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
