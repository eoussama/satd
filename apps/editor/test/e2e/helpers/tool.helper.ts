import type { Page } from "@playwright/test";
import type { ITextDraw } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import { expect } from "@playwright/test";

import { canvasToWindow, readTextDraws } from "./document.helper.ts";
import { readStageCursor } from "./stores.helper.ts";



/*
 * What the end-to-end tests do on the canvas with the mouse, told in canvas units, and what they read of what it did.
 */

/**
 * @description
 * What a click or a drag is made with
 */
export interface IPressOptions {

  /**
   * @description
   * The keys that are held with it, none unless given
   */
  readonly keys?: ReadonlyArray<string>;

  /**
   * @description
   * Whether the mouse button stays down where a drag goes, for a test to look or to go on. It is let go of unless told so.
   */
  readonly holds?: boolean;
}

/**
 * @description
 * Show the game's screen at 100%, where a canvas unit is a pixel of the window, for a drag that is to end at one unit and no other:
 * a mouse stands on whole pixels, and Firefox tells of no others
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once it shows so
 */
export async function showUnits(page: Page): Promise<void> {
  await page.keyboard.press("ControlOrMeta+0");
  await expect(page.getByRole("textbox", { name: "Zoom" })).toHaveValue("100%");
  // A stage of an odd size has the middle of the screen on half a pixel, where a mouse on whole ones is never on a unit.
  await page.evaluate("window.__SATD__.view.setState(({ camera }) => ({ camera: { ...camera, x: Math.round(camera.x), y: Math.round(camera.y) } }))");
}

/**
 * @description
 * Click a place of the game's canvas
 *
 * @param page - The page the editor is on
 * @param point - The place, in canvas units
 * @param options - What the click is made with
 * @returns A promise that settles once it is clicked
 */
export async function clickCanvas(page: Page, point: IPoint, options: IPressOptions = {}): Promise<void> {
  const { x, y } = await canvasToWindow(page, point);

  for (const key of options.keys ?? []) {
    await page.keyboard.down(key);
  }

  await page.mouse.click(x, y);

  for (const key of options.keys ?? []) {
    await page.keyboard.up(key);
  }
}

/**
 * @description
 * Drag from a place of the game's canvas to another
 *
 * @param page - The page the editor is on
 * @param from - Where the mouse button goes down, in canvas units
 * @param to - Where the mouse goes with it, in canvas units
 * @param options - What the drag is made with
 * @returns A promise that settles once the mouse is there, and has let go unless it holds
 */
export async function dragCanvas(page: Page, from: IPoint, to: IPoint, options: IPressOptions = {}): Promise<void> {
  const start = await canvasToWindow(page, from);
  const end = await canvasToWindow(page, to);

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();

  for (const key of options.keys ?? []) {
    await page.keyboard.down(key);
  }

  await page.mouse.move(end.x, end.y, { steps: 6 });

  if (options.holds !== true) {
    await page.mouse.up();

    for (const key of options.keys ?? []) {
      await page.keyboard.up(key);
    }
  }
}

/**
 * @description
 * Find the place under another where the cursor of the canvas is of a kind, which tells where a handle is
 *
 * @param page - The page the editor is on
 * @param from - The place to look down from, in canvas units
 * @param cursor - The cursor to find, as CSS names it
 * @returns The middle of the places that have it, in canvas units
 */
export async function findCursor(page: Page, from: IPoint, cursor: string): Promise<IPoint> {
  const found: Array<number> = [];

  for (let y = from.y; y < from.y + 100 && (found.length === 0 || found.at(-1) === y - 1); y++) {
    const place = await canvasToWindow(page, { x: from.x, y });

    await page.mouse.move(place.x, place.y);

    if (await readStageCursor(page) === cursor) {
      found.push(y);
    }
  }

  if (found.length === 0) {
    throw new Error(`Nowhere under ${from.x}, ${from.y} is the cursor ${cursor}`);
  }

  return { x: from.x, y: (found[0]! + found.at(-1)!) / 2 };
}

/**
 * @description
 * Read a TextDraw of the document by its name
 *
 * @param page - The page the editor is on
 * @param name - The name
 * @returns The TextDraw
 */
export async function readTextDraw(page: Page, name: string): Promise<ITextDraw> {
  const found = (await readTextDraws(page)).find(textdraw => textdraw.name === name);

  if (found === undefined) {
    throw new Error(`The document has no TextDraw called ${name}`);
  }

  return found;
}

/**
 * @description
 * Read where every TextDraw of the document is, with its name
 *
 * @param page - The page the editor is on
 * @returns A line for each, such as "Icon 100 120", in the order of the document
 */
export async function readPlaces(page: Page): Promise<Array<string>> {
  return (await readTextDraws(page)).map(({ name, position }) => `${name} ${position.x} ${position.y}`);
}
