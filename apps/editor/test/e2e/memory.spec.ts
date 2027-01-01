import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { canvasToWindow, setTextDraws } from "./helpers/document.helper.ts";
import { openEditor } from "./helpers/project.helper.ts";



/*
 * What the editor lets go of. It is asked of the editor as it is built: a build writes small functions into the larger ones they are used in,
 * and what such a function makes can hold on to all that is around it there, where it held on to nothing in the sources.
 */

/**
 * @description
 * Take note of the first TextDraw of every document there is from now on, in a way that keeps none of them
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the note is taken of each
 */
async function noteTextDraws(page: Page): Promise<void> {
  await page.evaluate(`(() => {
    window.noted = new Map();
    window.__SATD__.document.subscribe(({ history }) => window.noted.set(window.noted.size, new WeakRef(history.present.state.textdraws[0])));
  })()`);
}

/**
 * @description
 * Count the TextDraws that are still in memory of those the note was taken of, once the browser let go of what nothing holds.
 * A browser that cannot be told to do that has nothing to count, and the test is left out there.
 *
 * @param page - The page the editor is on
 * @returns A promise that settles with how many there were, and how many of them are still there
 */
async function countTextDraws(page: Page): Promise<{ readonly all: number; readonly kept: number }> {
  const session = await page.context().newCDPSession(page);

  test.skip(!await session.send("HeapProfiler.collectGarbage").then(() => true, () => false), "This browser lets go of things when it wants to");

  return page.evaluate("({ all: window.noted.size, kept: new Set([...window.noted.values()].flatMap(textdraw => textdraw.deref() ?? [])).size })");
}

test.describe("what the editor keeps in memory", () => {
  test("is nothing of what a drag went through, however long it took", async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, Array.from({ length: 20 }, (_, index) => ({ name: `item_${index}`, text: `Item ${index}`, position: { x: 40 + (index % 5) * 100, y: 40 + Math.floor(index / 5) * 80 } })));
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+a");
    await noteTextDraws(page);

    // The first of them stands at 40, 40, and goes along with all the others.
    const from = await canvasToWindow(page, { x: 46, y: 48 });

    await page.mouse.move(from.x, from.y);
    await page.mouse.down();

    for (let step = 1; step <= 60; step++) {
      await page.mouse.move(from.x + step * 2, from.y + step);
      // Each move is laid out and drawn.
      await page.evaluate("new Promise(resolve => requestAnimationFrame(resolve))");
    }

    await page.mouse.up();

    expect((await countTextDraws(page)).all).toBeGreaterThan(50);
    await expect.poll(async () => (await countTextDraws(page)).kept).toBeLessThan(10);
  });
});
