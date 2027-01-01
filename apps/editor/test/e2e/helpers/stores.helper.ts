import type { TNullable } from "@eoussama/core";
import type { Page } from "@playwright/test";
import type { ICamera, IPoint, IRect, ISize } from "@satd/viewport";



/*
 * What the end-to-end tests read from the stores of the editor, through the hook the build made for them holds.
 * Each expression is evaluated in the page, where `window.__SATD__` is the stores (src/core/e2e/hook.helper.ts).
 */

/**
 * @description
 * Wait for the hook, which is there once the editor runs: a little after the page is, as its texts are loaded first
 *
 * @param page - The page the editor is opened on
 * @returns A promise that settles once the stores can be read
 */
export async function waitForStores(page: Page): Promise<void> {
  await page.waitForFunction("window.__SATD__ !== undefined");
}

/**
 * @description
 * Read the camera the document is looked at from
 *
 * @param page - The page the editor is on
 * @returns The camera of the view store
 */
export async function readCamera(page: Page): Promise<ICamera> {
  return page.evaluate<ICamera>("window.__SATD__.view.getState().camera");
}

/**
 * @description
 * Read where the stage is in the window and how large it is
 *
 * @param page - The page the editor is on
 * @returns The stage of the view store, in CSS pixels
 */
export async function readStage(page: Page): Promise<IRect> {
  return page.evaluate<IRect>("window.__SATD__.view.getState().stage");
}

/**
 * @description
 * Read the target screen
 *
 * @param page - The page the editor is on
 * @returns The screen of the view store, in pixels
 */
export async function readScreen(page: Page): Promise<ISize> {
  return page.evaluate<ISize>("window.__SATD__.view.getState().screen");
}

/**
 * @description
 * Read where the pointer is over the stage
 *
 * @param page - The page the editor is on
 * @returns The position of the cursor store, in CSS pixels from the stage's corner, or null while the pointer is off it
 */
export async function readCursor(page: Page): Promise<TNullable<IPoint>> {
  return page.evaluate<TNullable<IPoint>>("window.__SATD__.cursor.getState().position");
}

/**
 * @description
 * Find the place of the stage a world point shows at, with the camera as it is
 *
 * @param page - The page the editor is on
 * @param point - The world point, in pixels of the target screen
 * @returns Its place in the window, in CSS pixels
 */
export async function toWindow(page: Page, point: IPoint): Promise<IPoint> {
  const [camera, stage] = await Promise.all([readCamera(page), readStage(page)]);

  return { x: stage.x + (point.x - camera.x) * camera.zoom, y: stage.y + (point.y - camera.y) * camera.zoom };
}

/**
 * @description
 * Find the world point a place of the window shows, with the camera as it is
 *
 * @param page - The page the editor is on
 * @param point - The place in the window, in CSS pixels
 * @returns The world point under it, in pixels of the target screen
 */
export async function toWorld(page: Page, point: IPoint): Promise<IPoint> {
  const [camera, stage] = await Promise.all([readCamera(page), readStage(page)]);

  return { x: camera.x + (point.x - stage.x) / camera.zoom, y: camera.y + (point.y - stage.y) / camera.zoom };
}

/**
 * @description
 * Read where a TextDraw of the document is placed
 *
 * @param page - The page the editor is on
 * @param index - Which TextDraw, counted from the first of the document, which is 0
 * @returns Its position, in canvas units
 */
export async function readPosition(page: Page, index: number): Promise<IPoint> {
  return page.evaluate<IPoint>(`window.__SATD__.document.getState().history.present.state.textdraws[${index}].position`);
}

/**
 * @description
 * Read the cursor the stage shows
 *
 * @param page - The page the editor is on
 * @returns The cursor, as CSS names it
 */
export async function readStageCursor(page: Page): Promise<string> {
  return page.evaluate<string>("getComputedStyle(document.querySelector('[data-slot=canvas]')).cursor");
}

/**
 * @description
 * Wait until nothing of the page changes by itself any more, for longer than anything of the editor waits before it says or keeps something
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the page is still
 */
export async function waitUntilStill(page: Page): Promise<void> {
  await page.evaluate(`new Promise((resolve) => {
    let rest = 0;
    const watch = new MutationObserver(() => wait());
    const wait = () => {
      clearTimeout(rest);
      rest = setTimeout(() => {
        watch.disconnect();
        resolve();
      }, 1000);
    };

    watch.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    wait();
  })`);
}
