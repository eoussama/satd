import type { Page } from "@playwright/test";
import type { ITextDraw } from "@satd/model";
import type { IRect } from "@satd/viewport";

import { expect } from "@playwright/test";

import { readShown } from "./game.helper.ts";
import { findScreen } from "./pixels.helper.ts";
import { readStage } from "./stores.helper.ts";



/*
 * How the end-to-end tests show a document in the game view, and hold what the window shows
 * against the pixels the packages paint for it.
 */

/**
 * @description
 * The game's screen in the tests of the game view, where a canvas unit is a pixel
 */
export const SCREEN = { width: 640, height: 448 };

/**
 * @description
 * Lay a document out on the screen of the tests and show it at 100%, where a pixel of the game's screen is a pixel of the window
 *
 * @param page - The page the editor is on
 * @param textdraws - The TextDraws of the document
 * @returns Where the game's screen is in the window, in CSS pixels
 */
export async function show(page: Page, textdraws: ReadonlyArray<ITextDraw>): Promise<IRect> {
  await page.evaluate(`(() => {
    window.__SATD__.view.getState().setScreen(${JSON.stringify(SCREEN)});
    window.__SATD__.document.getState().change("Fill", document => ({ ...document, textdraws: ${JSON.stringify(textdraws)} }));
  })()`);

  await page.keyboard.press("ControlOrMeta+0");
  await expect(page.getByRole("textbox", { name: "Zoom" })).toHaveValue("100%");

  // Nothing is over the stage: the pointer is on the top bar, so no TextDraw is framed.
  await page.mouse.move(8, 8);

  const stage = await readStage(page);
  const board = await findScreen(page, { x: Math.round(stage.width / 2), y: Math.round(stage.height / 2) });

  return { x: stage.x + board.x, y: stage.y + board.y, width: board.width, height: board.height };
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
export async function expectPainted(page: Page, clip: IRect, expected: Uint8Array): Promise<void> {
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
