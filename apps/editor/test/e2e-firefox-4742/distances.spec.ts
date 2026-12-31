import type { Page } from "@playwright/test";
import type { IPoint } from "@satd/viewport";

import { expect, test } from "@playwright/test";
import { EFont } from "@satd/model";

import { canvasToWindow, readSelection, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { readPixels } from "./helpers/pixels.helper.ts";
import { openEditor } from "./helpers/project.helper.ts";
import { readStage } from "./helpers/stores.helper.ts";
import { clickCanvas, readTextDraw, showUnits } from "./helpers/tool.helper.ts";



/**
 * @description
 * A panel that is locked, two slots on it, and one beside it
 */
const SHOP = [
  { name: "Panel", font: EFont.SPRITE, text: "LD_SPAC:white", position: { x: 100, y: 100 }, textSize: { x: 200, y: 200 } },
  { name: "First", font: EFont.SPRITE, text: "LD_SPAC:white", position: { x: 120, y: 130 }, textSize: { x: 40, y: 40 } },
  { name: "Second", font: EFont.SPRITE, text: "LD_SPAC:white", position: { x: 180, y: 130 }, textSize: { x: 40, y: 40 } },
  { name: "Icon", font: EFont.SPRITE, text: "LD_SPAC:white", position: { x: 400, y: 330 }, textSize: { x: 40, y: 40 } },
];

/**
 * @description
 * The color of the lines, as the canvas holds it: the token --guide of the style sheet
 */
const GUIDE = [255, 133, 190, 255];

/**
 * @description
 * Read what is measured, as the canvas draws it: the words it was given to write on the labels in their color
 *
 * @param page - The page the editor is on
 * @returns The numbers, in the order they are drawn
 */
async function readNumbers(page: Page): Promise<Array<string>> {
  return page.evaluate<Array<string>>("window.__WORDS__");
}

/**
 * @description
 * Have the page note the numbers each drawing of the canvas writes on a label
 *
 * @param page - The page, before the editor is opened on it
 * @returns A promise that settles once it does
 */
async function noteNumbers(page: Page): Promise<void> {
  await page.addInitScript(`
    window.__WORDS__ = [];
    const { clearRect, fillText } = CanvasRenderingContext2D.prototype;
    const isOverlay = context => context.canvas.dataset?.layer === "overlay";

    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (isOverlay(this)) { window.__WORDS__ = []; }
      return clearRect.apply(this, args);
    };
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (isOverlay(this) && this.font.startsWith("500 ")) { window.__WORDS__.push(text); }
      return fillText.call(this, text, ...args);
    };
  `);
}

/**
 * @description
 * Move the mouse to a place of the game's canvas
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
 * Count the pixels in the color of the lines along the row through a place of the canvas
 *
 * @param page - The page the editor is on
 * @param place - The place, in canvas units
 * @returns How many there are
 */
async function countAcross(page: Page, place: IPoint): Promise<number> {
  const { width, x, y } = await readStage(page);
  const at = await canvasToWindow(page, place);
  const row = await readPixels(page, "overlay", { x: 0, y: Math.round(at.y - y), width: Math.round(width), height: 1 });

  expect(at.x).toBeGreaterThan(x);

  return Array.from({ length: row.length / 4 }, (_, index) => row.slice(index * 4, index * 4 + 4)).filter(pixel => pixel.join() === GUIDE.join()).length;
}

test.describe("the distances with Alt held", () => {
  test.beforeEach(async ({ page }) => {
    await noteNumbers(page);
    await openEditor(page);
    await setTextDraws(page, SHOP);
    await showUnits(page);
    await page.evaluate("window.__SATD__.document.getState().setLocked(['Panel'], true); window.__SATD__.document.getState().select(['First'])");
  });

  test("show how far what is selected is from what is pointed at, on every side, and go with the key", async ({ page }) => {
    await pointAt(page, { x: 200, y: 150 });
    await expect.poll(() => readNumbers(page)).toEqual([]);

    await page.keyboard.down("Alt");
    await expect.poll(() => readNumbers(page)).toEqual(["20"]);
    // From 160 to 180, in the middle of the two, but for the dark edges of its ends.
    expect(await countAcross(page, { x: 200, y: 150 })).toBeGreaterThan(15);

    // The panel is locked, which a click passes through, and is measured to all the same.
    await pointAt(page, { x: 110, y: 290 });
    await expect.poll(() => readNumbers(page)).toEqual(["20", "140", "30", "130"]);

    // Apart both ways: across and down.
    await pointAt(page, { x: 420, y: 350 });
    await expect.poll(() => readNumbers(page)).toEqual(["240", "160"]);

    // To the screen where there is nothing, and over what is selected.
    await pointAt(page, { x: 560, y: 60 });
    await expect.poll(() => readNumbers(page)).toEqual(["120", "480", "130", "278"]);
    await pointAt(page, { x: 140, y: 150 });
    await expect.poll(() => readNumbers(page)).toEqual(["120", "480", "130", "278"]);

    await page.keyboard.up("Alt");
    await expect.poll(() => readNumbers(page)).toEqual([]);
    expect(await countAcross(page, { x: 200, y: 150 })).toBe(0);
    expect(await readSelection(page)).toEqual(["First"]);
  });

  test("come with the pointer where the key is down before it, and are gone from the press on, which drags a copy", async ({ page }) => {
    await page.mouse.move(700, 20);
    await page.keyboard.down("Alt");
    await pointAt(page, { x: 200, y: 150 });
    await expect.poll(() => readNumbers(page)).toEqual(["20"]);

    await pointAt(page, { x: 140, y: 150 });
    await page.mouse.down();
    await expect.poll(() => readNumbers(page)).toEqual([]);

    const { x, y } = await canvasToWindow(page, { x: 140, y: 250 });

    await page.mouse.move(x, y, { steps: 5 });
    await page.mouse.up();
    await page.keyboard.up("Alt");

    expect((await readTextDraws(page)).map(({ name }) => name)).toEqual(["Panel", "First", "First2", "Second", "Icon"]);
    expect((await readTextDraw(page, "First2")).position.x).toBe(120);
    expect((await readTextDraw(page, "First2")).position.y).toBeGreaterThan(200);
  });

  test("follow what the arrow keys nudge meanwhile", async ({ page }) => {
    await pointAt(page, { x: 200, y: 150 });
    await page.keyboard.down("Alt");
    await expect.poll(() => readNumbers(page)).toEqual(["20"]);

    const before = (await readTextDraw(page, "First")).position.x;

    await page.keyboard.press("ArrowLeft");
    await expect.poll(async () => (await readTextDraw(page, "First")).position.x).toBeLessThan(before);

    const { x } = (await readTextDraw(page, "First")).position;

    await expect.poll(async () => Number((await readNumbers(page))[0])).toBeCloseTo(180 - 40 - x, 1);
    await page.keyboard.up("Alt");
  });

  test("are not there with nothing selected, where Alt opens the menus of the browser as ever", async ({ page }) => {
    await page.evaluate("window.__SATD__.document.getState().select([])");
    await pointAt(page, { x: 200, y: 150 });

    // What the page keeps from the browser is told once everything has heard of the key.
    await page.evaluate("window.__KEPT__ = []; window.addEventListener('keyup', event => setTimeout(() => window.__KEPT__.push(event.defaultPrevented)))");
    await page.keyboard.press("Alt");
    await expect.poll(() => page.evaluate("window.__KEPT__")).toEqual([false]);
    expect(await readNumbers(page)).toEqual([]);

    // With something selected the same release is kept from it, with the pointer at rest.
    await page.evaluate("window.__SATD__.document.getState().select(['First'])");
    await page.keyboard.press("Alt");
    await expect.poll(() => page.evaluate("window.__KEPT__")).toEqual([false, true]);
  });

  test("have their numbers in view however far the view is zoomed in", async ({ page }) => {
    await clickCanvas(page, { x: 140, y: 150 });
    await page.keyboard.press("Shift+2");
    await page.keyboard.down("Alt");

    const stage = await readStage(page);

    await page.mouse.move(stage.x + stage.width - 30, stage.y + stage.height - 30);
    await expect.poll(() => readNumbers(page)).toEqual(["20", "140", "30", "130"]);
    await page.keyboard.up("Alt");
  });
});
