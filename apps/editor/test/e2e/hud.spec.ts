import type { Page } from "@playwright/test";
import type { ISize } from "@satd/viewport";

import { readFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";

import { expect, test } from "@playwright/test";
import { layoutHealth, layoutMap } from "@satd/hud";
import { createTextDraw } from "@satd/model";

import { KEEP_DELAY } from "../../src/core/consts/preview.const.ts";
import { buildDictionary, buildGameFiles, buildSprite } from "../../src/test/game.ts";
import { buildArchive } from "../../src/test/models.ts";
import { readPng } from "../../src/test/png.ts";
import { readPawn } from "./helpers/code.helper.ts";
import { addTextDraw, readSelection, readSteps, setTextDraws } from "./helpers/document.helper.ts";
import { playGame, readShown, removeFolder, writeFolder, writeGameFolder } from "./helpers/game.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { readPixels, waitForDrawing } from "./helpers/pixels.helper.ts";
import { openEditor, pickFromDocumentMenu, saveStatus, waitUntilSaved } from "./helpers/project.helper.ts";
import { readStage, toWindow } from "./helpers/stores.helper.ts";
import { clickCanvas } from "./helpers/tool.helper.ts";



/**
 * @description
 * The screens the rules of the HUD were measured on, one of each shape
 */
const SCREENS: ReadonlyArray<ISize> = [{ width: 1920, height: 1080 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }];

let game = "";

/**
 * @description
 * Show the game's screen at 100% in a color, with a place of it in the middle of the stage
 *
 * @param page - The page the editor is on
 * @param screen - How large the screen is
 * @param middle - The place, in pixels of the screen
 * @param middle.x - Its distance from the left of the screen
 * @param middle.y - Its distance from the top of the screen
 * @returns A promise that settles once it shows there
 */
async function lookAt(page: Page, screen: ISize, middle: { x: number; y: number }): Promise<void> {
  const stage = await readStage(page);

  const camera = { x: Math.round(middle.x - stage.width / 2), y: Math.round(middle.y - stage.height / 2), zoom: 1 };

  await page.evaluate(`window.__SATD__.view.getState().restore(${JSON.stringify(screen)}, ${JSON.stringify(camera)}, { kind: "color", color: 0x204060FF })`);
}

/**
 * @description
 * Tell where a part of the screen lies among the pixels of the canvases of the stage
 *
 * @param page - The page the editor is on
 * @param place - The place, in pixels of the screen
 * @param place.x - Its distance from the left of the screen
 * @param place.y - Its distance from the top of the screen
 * @returns The place, in pixels of the canvases
 */
async function toCanvas(page: Page, place: { x: number; y: number }): Promise<{ x: number; y: number }> {
  const [stage, point] = await Promise.all([readStage(page), toWindow(page, place)]);

  return { x: Math.round(point.x - stage.x), y: Math.round(point.y - stage.y) };
}

/**
 * @description
 * Count how many pixels of what SA-MP shows over the screen are drawn
 *
 * @param page - The page the editor is on
 * @returns How many pixels of the canvas of the client are not see-through
 */
async function countClient(page: Page): Promise<number> {
  await waitForDrawing(page);

  return page.evaluate<number>(`(() => {
    const canvas = document.querySelector('canvas[data-layer="client"]');

    // It has no size until something is drawn on it.
    return canvas.width === 0 ? 0 : canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data.filter((value, index) => index % 4 === 3 && value > 0).length;
  })()`);
}

test.describe("what the game shows over a screen", () => {
  test.beforeAll(async () => {
    game = await writeGameFolder();
  });

  test.afterAll(async () => {
    await removeFolder(game);
  });

  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("is off to begin with, and each part is turned on by itself, from the panel, the View menu and the command menu", async ({ page }) => {
    const section = page.getByRole("region", { name: "What the game shows" });

    await expect(section.getByRole("switch")).toHaveCount(8);
    await expect(section.getByRole("switch", { checked: true })).toHaveCount(0);
    expect(await countClient(page)).toBe(0);

    await section.getByRole("switch", { name: "Health and armour" }).click();
    await page.getByRole("button", { name: "View", exact: true }).click();
    await page.getByRole("menuitem", { name: "HUD" }).press("ArrowRight");

    const menu = page.getByRole("menu").last();

    await expect(menu.getByRole("menuitemcheckbox", { name: "Health and armour" })).toHaveAttribute("aria-checked", "true");
    await menu.getByRole("menuitemcheckbox", { name: "Chat" }).click();
    await expect(menu.getByRole("menuitemcheckbox", { name: "Chat" })).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect.poll(async () => countClient(page)).toBeGreaterThan(0);

    await command(page, "money", /^Money/);
    await page.keyboard.press("Escape");
    await expect(section.getByRole("switch", { checked: true })).toHaveCount(3);
    await expect(section.getByRole("switch", { name: "Money" })).toBeChecked();

    await section.getByRole("button", { name: "Hide all" }).click();
    await expect(section.getByRole("switch", { checked: true })).toHaveCount(0);
    await expect.poll(async () => countClient(page)).toBe(0);
  });

  test("has the bar of the health to the pixel where the game has it, on a screen of each shape", async ({ page }) => {
    await page.getByRole("switch", { name: "Health and armour" }).click();

    for (const screen of SCREENS) {
      const { rectangle } = layoutHealth(screen, 100);
      const [left, right] = [Math.ceil(rectangle.left), Math.ceil(rectangle.right)];
      const [top, bottom] = [Math.ceil(rectangle.top), Math.ceil(rectangle.bottom)];

      await lookAt(page, screen, { x: right - 100, y: 200 });

      const at = await toCanvas(page, { x: left - 1, y: top - 1 });
      const [width, height] = [right - left + 2, bottom - top + 2];

      await expect(async () => {
        const pixels = await readPixels(page, "content", { ...at, width, height });
        const read = (x: number, y: number): Array<number> => pixels.slice((y * width + x) * 4, (y * width + x) * 4 + 3);

        const [across, down] = [Math.floor(width / 2), Math.floor(height / 2)];

        // What lies behind right beside it, its black edge from the first pixel to the last, and red within.
        expect([read(0, down), read(width - 1, down), read(across, 0), read(across, height - 1)], `beside it, ${screen.width} by ${screen.height}`).toEqual(Array.from({ length: 4 }).fill([0x20, 0x40, 0x60]));
        expect([read(1, down), read(width - 2, down), read(across, 1), read(across, height - 2)], `its edge, ${screen.width} by ${screen.height}`).toEqual(Array.from({ length: 4 }).fill([0, 0, 0]));
        expect(read(across, down)[0]).toBeGreaterThan(150);
      }).toPass();
    }
  });

  test("lies under every TextDraw and over what is behind them, with the chat over all, in the game view", async ({ page }) => {
    await playGame(page, game);

    const screen = { width: 1024, height: 768 };
    const { rectangle } = layoutHealth(screen, 100);
    const bar = { x: Math.round((rectangle.left + rectangle.right) / 2), y: Math.round((rectangle.top + rectangle.bottom) / 2) };

    await lookAt(page, screen, { x: 700, y: 200 });
    await page.getByRole("switch", { name: "Health and armour" }).click();
    await page.getByRole("switch", { name: "Chat" }).click();
    await page.mouse.move(8, 8);

    const place = await toWindow(page, bar);
    const beside = await toWindow(page, { x: rectangle.right + 14, y: bar.y });
    const read = async (point: { x: number; y: number }): Promise<Array<number>> => (await readShown(page, { x: Math.round(point.x), y: Math.round(point.y), width: 1, height: 1 })).slice(0, 3);

    await expect.poll(async () => (await read(place))[0]).toBeGreaterThan(150);
    expect(await read(beside)).toEqual([0x20, 0x40, 0x60]);

    // A box over the whole screen hides the bar, and not the chat.
    await setTextDraws(page, [createTextDraw({ id: "Box", name: "Box", text: "_", useBox: true, boxColor: 0x00FF00FF, position: { x: 0, y: 0 }, textSize: { x: 640, y: 0 }, letterSize: { x: 0, y: 60 } })]);
    await expect.poll(async () => read(place)).toEqual([0, 255, 0]);
    expect(await countClient(page)).toBeGreaterThan(0);
  });

  test("has the ground of the map from the archive of models, each tile where San Andreas has it, and after a reload without the folder too", async ({ page }) => {
    // Grove Street is a few meters left of where the one tile ends and the next begins. The ring of the tests would hide both, so this one is clear.
    const clear = [255, 255, 255, 0] as const;
    const [red, blue] = [[200, 40, 40, 255], [40, 40, 200, 255]] as const;
    const folder = await writeFolder(new Map([
      ...buildGameFiles(),
      ["models/hud.txd", buildDictionary(["radardisc", "radar_north", "radar_centre"].map(name => buildSprite(name, 16, clear, clear, "8888")))],
      ["models/gta3.img", buildArchive({
        "radar118.txd": buildDictionary([buildSprite("radar118", 16, red, red, "8888")]),
        "radar119.txd": buildDictionary([buildSprite("radar119", 16, blue, blue, "8888")]),
      })],
    ]));
    const screen = { width: 1280, height: 800 };
    const { center, rectangle } = layoutMap(screen, "current");
    const readSides = async (): Promise<ReadonlyArray<ReadonlyArray<number>>> => Promise.all([-30, 30].map(async (across) => {
      const at = await toCanvas(page, { x: Math.round(center.x + across), y: Math.round(center.y) });

      return (await readPixels(page, "content", { ...at, width: 1, height: 1 })).slice(0, 3);
    }));

    await playGame(page, folder);
    await page.getByRole("switch", { name: "Map", exact: true }).click();
    await lookAt(page, screen, center);
    await expect.poll(readSides).toEqual([red.slice(0, 3), blue.slice(0, 3)]);

    // It is cut to an oval: the corner of its rectangle shows what lies behind.
    const corner = await toCanvas(page, { x: Math.ceil(rectangle.left) + 2, y: Math.ceil(rectangle.top) + 2 });

    expect((await readPixels(page, "content", { ...corner, width: 1, height: 1 })).slice(0, 3)).toEqual([0x20, 0x40, 0x60]);

    // What was read of the archive is kept a moment later, and the archive is not asked for again.
    await expect.poll(async () => page.evaluate("indexedDB.databases().then(all => all.length)")).toBeGreaterThan(0);
    await page.waitForTimeout(KEEP_DELAY * 2);
    await removeFolder(folder);
    await page.reload();
    await expect(page.getByRole("switch", { name: "Map", exact: true })).toBeChecked();
    await lookAt(page, screen, center);
    await expect.poll(readSides).toEqual([red.slice(0, 3), blue.slice(0, 3)]);
  });

  test("is a sight alone: nothing of it is selected, counted, in the code or a step to undo, and the project stays saved", async ({ page }) => {
    await addTextDraw(page);
    await waitUntilSaved(page);
    await page.keyboard.press("Escape");

    const steps = await readSteps(page);
    const code = await readPawn(page);

    await command(page, "show all of the HUD", /HUD/);
    await expect(page.getByRole("switch", { name: "Map", exact: true })).toBeChecked();
    // On the map, and on the chat.
    await clickCanvas(page, { x: 70, y: 380 });
    await clickCanvas(page, { x: 33, y: 25 });

    expect(await readSelection(page)).toEqual([]);
    expect(await readSteps(page)).toBe(steps);
    expect(await readPawn(page)).toBe(code);
    await expect(page.getByRole("status")).toHaveText("1 TextDraw");
    await expect(saveStatus(page)).toHaveText("Saved");
  });

  test("is as it was left once the editor is loaded again, with the client and the lines of the chat", async ({ page }) => {
    const section = page.getByRole("region", { name: "What the game shows" });

    await section.getByRole("switch", { name: "Chat" }).click();
    await section.getByRole("combobox", { name: "Client" }).click();
    await page.getByRole("option", { name: "Map stretched" }).click();
    await section.getByRole("spinbutton", { name: "Chat lines" }).fill("15");
    await page.keyboard.press("Enter");
    await page.reload();

    await expect(section.getByRole("switch", { name: "Chat" })).toBeChecked();
    await expect(section.getByRole("combobox", { name: "Client" })).toHaveText("Map stretched");
    await expect(section.getByRole("spinbutton", { name: "Chat lines" })).toHaveValue("15");
    await expect.poll(async () => countClient(page)).toBeGreaterThan(0);
  });

  test("has a chat of as many lines as are typed after a click into the field, and of no more than it can have", async ({ page }) => {
    await page.getByRole("switch", { name: "Chat", exact: true }).click();

    const lines = page.getByRole("spinbutton", { name: "Chat lines" });

    for (const [typed, kept] of [["17", "17"], ["50", "20"], ["3", "10"]] as const) {
      await lines.click();
      await page.keyboard.type(typed);
      await page.keyboard.press("Enter");
      await expect(lines).toHaveValue(kept);
      await page.keyboard.press("Escape");
    }
  });

  test("is in an exported picture only when it is asked for there", async ({ page }) => {
    await playGame(page, game);
    await page.evaluate("window.__SATD__.view.getState().setScreen({ width: 1024, height: 768 })");
    await page.getByRole("switch", { name: "Health and armour" }).click();
    await pickFromDocumentMenu(page, /^Export as a picture/);

    const dialog = page.getByRole("dialog", { name: "Export as a picture" });
    const { rectangle } = layoutHealth({ width: 1024, height: 768 }, 100);
    const read = async (): Promise<Array<number>> => {
      await expect(dialog.getByRole("button", { name: "Download" })).toBeEnabled();

      const [file] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download" }).click()]);
      const { pixels, width } = await readPng(await readFile(await file.path()), async bytes => inflateSync(bytes));
      const at = (Math.round((rectangle.top + rectangle.bottom) / 2) * width + Math.round((rectangle.left + rectangle.right) / 2)) * 4;

      return Array.from(pixels.slice(at, at + 3));
    };

    await expect(dialog.getByRole("switch", { name: "HUD" })).not.toBeChecked();
    expect(await read()).toEqual([0, 0, 0]);

    await dialog.getByRole("switch", { name: "HUD" }).click();
    await expect.poll(async () => (await read())[0]).toBeGreaterThan(150);
  });
});
