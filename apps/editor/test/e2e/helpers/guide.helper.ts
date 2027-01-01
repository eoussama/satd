import type { Page } from "@playwright/test";
import type { IPoint } from "@satd/viewport";

import type { IPressOptions } from "./tool.helper.ts";

import { canvasToWindow } from "./document.helper.ts";
import { readStage, waitForStores } from "./stores.helper.ts";



/*
 * What the end-to-end tests do with the guides, and what they read of them.
 */

/**
 * @description
 * How far into a ruler the tests press it, in CSS pixels
 */
const RULER_PRESS = 8;

/**
 * @description
 * Find a place on a ruler
 *
 * @param page - The page the editor is on
 * @param ruler - The one at the top or the one at the left
 * @returns The place in the window, half along the ruler
 */
export async function rulerToWindow(page: Page, ruler: "left" | "top"): Promise<IPoint> {
  const { x, y, width, height } = await readStage(page);

  return ruler === "top" ? { x: x + width / 2, y: y + RULER_PRESS } : { x: x + RULER_PRESS, y: y + height / 2 };
}

/**
 * @description
 * Drag a guide out of a ruler
 *
 * @param page - The page the editor is on
 * @param ruler - The one at the top, which level guides come out of, or the one at the left
 * @param to - Where the mouse goes with it, in canvas units
 * @param options - What the drag is made with
 * @returns A promise that settles once the mouse is there, and has let go unless it holds
 */
export async function pullGuide(page: Page, ruler: "left" | "top", to: IPoint, options: IPressOptions = {}): Promise<void> {
  const start = await rulerToWindow(page, ruler);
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
 * Read where the guides of the project are
 *
 * @param page - The page the editor is on
 * @returns The axis and the place of each, such as "x 320", in the order they were made
 */
export async function readGuides(page: Page): Promise<Array<string>> {
  await waitForStores(page);

  return page.evaluate<Array<string>>("window.__SATD__.readGuides().map(({ axis, position }) => axis + ' ' + position)");
}
