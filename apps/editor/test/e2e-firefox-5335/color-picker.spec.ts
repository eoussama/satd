import type { Locator, Page } from "@playwright/test";
import type { IPoint } from "@satd/viewport";

import { expect, test } from "@playwright/test";
import { EFont } from "@satd/model";

import { buildGameFiles } from "../../src/test/game.ts";
import { canvasToWindow, readSelection, readSteps, setTextDraws, tool } from "./helpers/document.helper.ts";
import { playGame, removeFolder, writeFolder } from "./helpers/game.helper.ts";
import { openEditor, toast } from "./helpers/project.helper.ts";
import { readCamera, readCursor, readStage, readStageCursor, toWorld } from "./helpers/stores.helper.ts";
import { clickCanvas, readTextDraw, showUnits } from "./helpers/tool.helper.ts";



/**
 * @description
 * A panel that is faint, a text and a picture on it, and an icon beside it
 */
const SHOP = [
  { name: "back", text: "_", useBox: true, boxColor: 0x10141FE0, position: { x: 100, y: 100 }, letterSize: { x: 0, y: 20 }, textSize: { x: 300, y: 0 }, shadow: 0 },
  { name: "title", text: "MMMM", font: EFont.PRICEDOWN, color: 0xF2C14EFF, position: { x: 120, y: 120 }, letterSize: { x: 1.5, y: 6 }, shadow: 0 },
  { name: "slot", font: EFont.SPRITE, text: "LD_SPAC:white", color: 0x2060A0C0, position: { x: 120, y: 200 }, textSize: { x: 60, y: 60 } },
  { name: "icon", font: EFont.SPRITE, text: "LD_SPAC:white", color: 0xFFFFFF40, position: { x: 400, y: 200 }, textSize: { x: 60, y: 60 } },
];

/**
 * @description
 * Find the magnifier beside the pointer
 *
 * @param page - The page the editor is on
 * @returns The magnifier
 */
function lens(page: Page): Locator {
  return page.locator("[data-slot=color-lens]");
}

/**
 * @description
 * Point at a place of the game's canvas with the mouse
 *
 * @param page - The page the editor is on
 * @param place - The place, in canvas units
 * @returns A promise that settles once it is there
 */
async function pointAt(page: Page, place: IPoint): Promise<void> {
  const { x, y } = await canvasToWindow(page, place);

  await page.mouse.move(x, y);
}

/**
 * @description
 * Select TextDraws by their names, or none
 *
 * @param page - The page the editor is on
 * @param names - The names
 * @returns A promise that settles once they are
 */
async function select(page: Page, ...names: ReadonlyArray<string>): Promise<void> {
  await page.evaluate(`window.__SATD__.document.getState().select(${JSON.stringify(names)})`);
}

test.describe("the color picker", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, SHOP);
    await showUnits(page);
  });

  test("shows what is under the pointer and gives its color to what is selected with a click, in one step, and is put down with that", async ({ page }) => {
    await select(page, "icon");

    const steps = await readSteps(page);

    await tool(page, "Color picker").click();
    await expect(tool(page, "Color picker")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-slot=tool-status]")).toContainText("Click to take a tint for icon.");
    await pointAt(page, { x: 200, y: 280 });
    expect(await readStageCursor(page)).toBe("crosshair");
    await expect(lens(page)).toBeVisible();
    await expect(lens(page)).toContainText("0x10141FE0");
    await expect(lens(page)).toContainText("Box of back");
    await pointAt(page, { x: 140, y: 150 });
    await expect(lens(page)).toContainText("0xF2C14EFF");
    await expect(lens(page)).toContainText("Text of title");
    await pointAt(page, { x: 150, y: 230 });
    await expect(lens(page)).toContainText("Picture of slot");
    await clickCanvas(page, { x: 150, y: 230 });

    expect((await readTextDraw(page, "icon")).color).toBe(0x2060A0C0);
    expect(await readSteps(page)).toBe(steps + 1);
    expect(await readSelection(page)).toEqual(["icon"]);
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");
    await expect(lens(page)).toHaveCount(0);

    await page.keyboard.press("ControlOrMeta+z");
    expect((await readTextDraw(page, "icon")).color).toBe(0xFFFFFF40);
  });

  test("takes nothing on the checkerboard and off the screen, stays taken up, and is put down by its key, V and Escape with nothing changed", async ({ page }) => {
    await select(page, "icon");
    await page.evaluate("window.__SATD__.view.getState().setBackground({ kind: 'checkerboard', color: 255 })");
    await page.keyboard.press("i");
    await pointAt(page, { x: 500, y: 60 });
    await expect(lens(page)).toContainText("Nothing here");
    await clickCanvas(page, { x: 500, y: 60 });
    await clickCanvas(page, { x: 20, y: -10 });
    await expect(tool(page, "Color picker")).toHaveAttribute("aria-pressed", "true");

    for (const key of ["i", "v", "Escape"]) {
      if (key !== "i") {
        await page.keyboard.press("i");
      }

      await expect(tool(page, "Color picker")).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press(key);
      await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");
    }

    expect((await readTextDraw(page, "icon")).color).toBe(0xFFFFFF40);
    expect(await readSelection(page)).toEqual(["icon"]);
  });

  test("keeps the alpha of what is selected where the color behind has none", async ({ page }) => {
    await page.evaluate("window.__SATD__.view.getState().setBackground({ kind: 'color', color: 0x4C8373FF })");
    await select(page, "icon");
    await page.keyboard.press("i");
    await pointAt(page, { x: 500, y: 60 });
    await expect(lens(page)).toContainText("#4C8373");
    await expect(lens(page)).toContainText("Background");
    await clickCanvas(page, { x: 500, y: 60 });
    expect((await readTextDraw(page, "icon")).color).toBe(0x4C837340);
  });

  test("goes by a pixel of the screen with the arrow keys and by ten with Shift, has the canvas follow it, and takes the color with Enter", async ({ page }) => {
    await select(page, "icon");
    await page.mouse.move(700, 20);
    await page.keyboard.press("i");
    await expect(lens(page)).toBeAttached();
    await expect(lens(page)).toBeHidden();

    // The first press shows where it is: in the middle of the view.
    await page.keyboard.press("ArrowRight");
    await expect(lens(page)).toBeVisible();
    await expect(page.locator("[data-slot=color-mark]")).toBeVisible();

    const read = async (): Promise<IPoint> => {
      const [cursor, stage] = [await readCursor(page), await readStage(page)];
      const { x, y } = await toWorld(page, { x: stage.x + cursor!.x, y: stage.y + cursor!.y });

      return { x: Math.floor(x), y: Math.floor(y) };
    };
    const start = await read();

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Shift+ArrowUp");
    expect(await read()).toEqual({ x: start.x + 1, y: start.y - 10 });
    expect((await readTextDraw(page, "icon")).position).toEqual({ x: 400, y: 200 });

    // On and on to the left it comes to the edge of the view, which goes along, and to that of the screen, where it ends.
    await page.evaluate("window.__SATD__.view.getState().zoomTo(3)");

    const before = await readCamera(page);

    for (let press = 0; press < 110; press++) {
      await page.keyboard.press("Shift+ArrowLeft");
    }

    expect((await readCamera(page)).x).toBeLessThan(before.x);
    expect((await read()).x).toBe(0);

    await page.evaluate("window.__SATD__.view.getState().fitScreen()");
    await pointAt(page, { x: 150, y: 230 });
    await expect(lens(page)).toContainText("Picture of slot");
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("[data-slot=color-mark]")).toBeVisible();
    await page.keyboard.press("Enter");
    expect((await readTextDraw(page, "icon")).color).toBe(0x2060A0C0);
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");
  });

  test("stands beside the pointer and on its other side at the edge of the canvas, never off it", async ({ page }) => {
    await page.keyboard.press("i");

    const stage = await readStage(page);

    for (const [x, y, isLeft, isAbove] of [[300, 200, false, false], [stage.width - 20, 200, true, false], [stage.width - 20, stage.height - 20, true, true]] as const) {
      await page.mouse.move(stage.x + x, stage.y + y);
      await expect(lens(page)).toBeVisible();
      await expect.poll(async () => {
        const box = (await lens(page).boundingBox())!;

        return [Math.round(isLeft ? stage.x + x - box.x - box.width : box.x - stage.x - x), Math.round(isAbove ? stage.y + y - box.y - box.height : box.y - stage.y - y)];
      }).toEqual([16, 16]);
      await expect(lens(page)).toBeInViewport({ ratio: 1 });
    }
  });

  test("goes on with the wheel, Space and a shortcut that zooms while it is taken up", async ({ page }) => {
    await page.keyboard.press("i");
    await pointAt(page, { x: 150, y: 230 });
    await page.keyboard.press("ControlOrMeta+=");
    await expect.poll(async () => (await readCamera(page)).zoom).toBe(1.5);

    const before = await readCamera(page);
    const { x, y } = await canvasToWindow(page, { x: 150, y: 230 });

    await page.mouse.move(x, y);
    await page.keyboard.down("Space");
    await page.mouse.down();
    await page.mouse.move(x + 40, y);
    await page.mouse.up();
    await page.keyboard.up("Space");
    expect((await readCamera(page)).x).toBeLessThan(before.x);
    await expect(tool(page, "Color picker")).toHaveAttribute("aria-pressed", "true");
    await expect(lens(page)).toContainText("Picture of slot");
  });

  test("shows the letters of the user's own game pixel by pixel, and gives the color they were given all the same", async ({ page }) => {
    const game = await writeFolder(buildGameFiles());

    await playGame(page, game);
    await select(page, "icon");
    await page.keyboard.press("i");

    // Somewhere on the letters, between which the box is.
    const found = new Set<string>();

    for (let x = 122; x < 240; x += 6) {
      await pointAt(page, { x, y: 145 });
      await expect(lens(page)).toBeVisible();
      await page.waitForTimeout(40);
      found.add((await lens(page).textContent()) ?? "");
    }

    expect([...found].filter(text => !["0xF2C14EFFText of title", "0x10141FE0Box of back"].includes(text))).toEqual([]);
    expect(found).toContain("0xF2C14EFFText of title");
    await removeFolder(game);
  });
});

test.describe("a color taken out of the picker of another", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    // A text has a color of its background to pick while it has a shadow.
    await setTextDraws(page, [...SHOP.map(textdraw => textdraw.name === "title" ? { ...textdraw, shadow: 1 } : textdraw), { name: "car", font: EFont.PREVIEW, position: { x: 480, y: 200 }, textSize: { x: 60, y: 60 }, color: 0xFFFFFFFF, preview: { model: 411, rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [-1, -1] } }]);
    await showUnits(page);
  });

  /**
   * @description
   * Press the pipette in the picker of a color
   *
   * @param page - The page the editor is on
   * @param swatch - What the swatch that opens the picker is called
   * @returns A promise that settles once the tool is taken up and the picker is closed
   */
  async function pressPipette(page: Page, swatch: string): Promise<void> {
    await page.getByRole("button", { name: swatch, exact: true }).click();
    await page.getByRole("button", { name: "Take a color from the canvas" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(tool(page, "Color picker")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  }

  test("goes to that color and to no other, for every color of the properties, and the swatch has the keys again", async ({ page }) => {
    for (const [name, swatch, key, hint] of [
      ["title", "Pick the color", "color", "a text color for title"],
      ["title", "Pick the background color", "backgroundColor", "a background color for title"],
      ["back", "Pick the box color", "boxColor", "a box color for back"],
      ["icon", "Pick the tint", "color", "a tint for icon"],
      ["car", "Pick the tint of the model", "color", "a tint for car"],
      ["car", "Pick the color behind the model", "backgroundColor", "a background color for car"],
    ] as const) {
      await select(page, name);

      const before = await readTextDraw(page, name);

      await pressPipette(page, swatch);
      await expect(page.locator("[data-slot=tool-status]")).toContainText(`Click to take ${hint}.`);
      await clickCanvas(page, { x: 150, y: 230 });
      expect(await readTextDraw(page, name)).toEqual({ ...before, [key]: 0x2060A0C0 });
      await expect(page.getByRole("button", { name: swatch, exact: true })).toBeFocused();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.keyboard.press("ControlOrMeta+z");
    }
  });

  test("goes to the background of the project, which stays solid", async ({ page }) => {
    await select(page);
    await page.evaluate("window.__SATD__.view.getState().setBackground({ kind: 'color', color: 0x4C8373FF })");
    await pressPipette(page, "Pick the background color");
    await expect(page.locator("[data-slot=tool-status]")).toContainText("Click to take a background color for the screen.");
    await clickCanvas(page, { x: 200, y: 280 });
    expect(await page.evaluate("window.__SATD__.view.getState().background.color")).toBe(0x10141FFF);
  });

  test("is asked for with the key too, gives the keys back with Escape and with nothing changed, and is for what is selected once that is something else", async ({ page }) => {
    await select(page, "title");
    await page.getByRole("button", { name: "Pick the background color", exact: true }).click();
    await expect(page.getByRole("slider", { name: "Hue" })).toBeVisible();
    await page.keyboard.press("i");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(tool(page, "Color picker")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Pick the background color", exact: true })).toBeFocused();

    await pressPipette(page, "Pick the background color");
    await select(page, "icon");
    await expect(page.locator("[data-slot=tool-status]")).toContainText("Click to take a tint for icon.");
    await clickCanvas(page, { x: 200, y: 280 });
    expect((await readTextDraw(page, "icon")).color).toBe(0x10141FE0);
    expect((await readTextDraw(page, "title")).backgroundColor).not.toBe(0x10141FE0);
  });

  test("goes to that color still once the zoom tool was held to look closer", async ({ page }) => {
    await select(page, "title");

    const before = await readTextDraw(page, "title");

    await pressPipette(page, "Pick the background color");
    await page.keyboard.down("z");
    await clickCanvas(page, { x: 150, y: 230 });
    await page.keyboard.up("z");
    await expect(tool(page, "Color picker")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-slot=tool-status]")).toContainText("Click to take a background color for title.");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await clickCanvas(page, { x: 150, y: 230 });
    expect(await readTextDraw(page, "title")).toEqual({ ...before, backgroundColor: 0x2060A0C0 });
  });

  test("is not offered in the preview, which has no canvas", async ({ page }) => {
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await page.getByRole("button", { name: "Pick the hover color" }).click();
    await expect(page.getByRole("slider", { name: "Hue" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Take a color from the canvas" })).toHaveCount(0);
  });
});

test.describe("the color picker with nothing selected", () => {
  test.use({ permissions: [] });

  test("copies the color as Pawn writes it, by the pointer and by the keys, and says so", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
    await openEditor(page);
    await setTextDraws(page, SHOP);
    await showUnits(page);
    await page.keyboard.press("i");
    await expect(lens(page)).toBeAttached();
    await clickCanvas(page, { x: 140, y: 150 });
    await expect(toast(page, "Copied 0xF2C14EFF")).toBeVisible();
    expect(await page.evaluate("navigator.clipboard.readText()")).toBe("0xF2C14EFF");

    await page.keyboard.press("i");
    await pointAt(page, { x: 200, y: 280 });
    await expect(lens(page)).toContainText("Box of back");
    await page.keyboard.press("Enter");
    await expect(toast(page, "Copied 0x10141FE0")).toBeVisible();
    expect(await page.evaluate("navigator.clipboard.readText()")).toBe("0x10141FE0");
  });
});

test.describe("the color picker under a finger", () => {
  test.use({ hasTouch: true });

  test("shows the magnifier over the finger, takes the color where it is lifted, and gives up on a second one", async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, SHOP);
    await showUnits(page);
    await select(page, "icon");
    await tool(page, "Color picker").click();

    const session = await page.context().newCDPSession(page);
    const send = async (type: "touchEnd" | "touchMove" | "touchStart", ...at: ReadonlyArray<IPoint>): Promise<void> => {
      await session.send("Input.dispatchTouchEvent", { type, touchPoints: at.map((point, id) => ({ ...point, id })) });
    };
    const [from, to] = [await canvasToWindow(page, { x: 250, y: 280 }), await canvasToWindow(page, { x: 150, y: 230 })];

    await send("touchStart", from);
    await expect(lens(page)).toContainText("Box of back");
    await send("touchStart", from, { x: from.x + 80, y: from.y });
    await expect(lens(page)).toBeHidden();
    await send("touchEnd");
    expect((await readTextDraw(page, "icon")).color).toBe(0xFFFFFF40);
    await expect(tool(page, "Color picker")).toHaveAttribute("aria-pressed", "true");

    const [start, end] = [await canvasToWindow(page, { x: 250, y: 280 }), await canvasToWindow(page, { x: 150, y: 230 })];

    await send("touchStart", start);

    for (let step = 1; step <= 6; step++) {
      await send("touchMove", { x: start.x + (end.x - start.x) * step / 6, y: start.y + (end.y - start.y) * step / 6 });
    }

    await expect(lens(page)).toContainText("Picture of slot");
    expect((await lens(page).boundingBox())!.y + (await lens(page).boundingBox())!.height).toBeLessThan(to.y);
    await send("touchEnd");
    await expect.poll(async () => (await readTextDraw(page, "icon")).color).toBe(0x2060A0C0);
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");
  });
});
