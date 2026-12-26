import type { CDPSession, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

<<<<<<< HEAD
import { addTextDraw, canvasToWindow, property, readSelection, readTextDraws } from "./helpers/document.helper.ts";
import { openEditor, pickFromDocumentMenu, readTabs, renameDocument, tab } from "./helpers/project.helper.ts";
=======
import { addTextDraw, canvasToWindow, property, readSelection, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { readGuides, rulerToWindow } from "./helpers/guide.helper.ts";
>>>>>>> ab398c87 (chore: test the guides end to end, with the mouse, the keyboard, a finger and a pen, and that no picture has them)
import { readCamera, toWorld } from "./helpers/stores.helper.ts";



/**
 * @description
 * A finger on the screen, as the browser is told of it
 */
interface IFinger {

  /**
   * @description
   * Its distance from the left of the window, in CSS pixels
   */
  x: number;

  /**
   * @description
   * Its distance from the top of the window, in CSS pixels
   */
  y: number;

  /**
   * @description
   * What tells it from the other fingers
   */
  id: number;
}

/**
 * @description
 * Open the channel real touches are sent to the browser through, which the mouse of the tests cannot make
 *
 * @param page - The page the editor is on
 * @returns The session to send touches through
 */
async function openTouch(page: Page): Promise<CDPSession> {
  return page.context().newCDPSession(page);
}

/**
 * @description
 * Put fingers down on the screen, slide them to other places the way a hand does, a little at a time, and lift them.
 * Fingers that jumped there at once would be a flick to the browser, which then takes the next tap for the end of it.
 *
 * @param page - The page the editor is on
 * @param session - The session touches are sent through
 * @param from - Where each finger goes down
 * @param to - Where each finger is lifted, in the order they went down
 * @returns A promise that settles once the fingers are lifted
 */
async function slide(page: Page, session: CDPSession, from: Array<IFinger>, to: Array<IFinger>): Promise<void> {
  const steps = 8;

  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: from });

  for (let step = 1; step <= steps; step++) {
    const touchPoints = from.map((finger, index) => ({
      id: finger.id,
      x: finger.x + ((to[index]?.x ?? finger.x) - finger.x) * step / steps,
      y: finger.y + ((to[index]?.y ?? finger.y) - finger.y) * step / steps,
    }));

    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints });
    await page.waitForTimeout(20);
  }

  await page.waitForTimeout(150);
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test.describe("the canvas under fingers", () => {
  test.use({ hasTouch: true });

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
  });

  test("is panned by two fingers that move together", async ({ page }) => {
    const session = await openTouch(page);
    const before = await readCamera(page);

    await slide(page, session, [{ x: 600, y: 300, id: 0 }, { x: 700, y: 300, id: 1 }], [{ x: 640, y: 360, id: 0 }, { x: 740, y: 360, id: 1 }]);

    await expect.poll(async () => (await readCamera(page)).x).toBeCloseTo(before.x - 40 / before.zoom, 4);

    const after = await readCamera(page);

    expect(after.y).toBeCloseTo(before.y - 60 / before.zoom, 4);
    expect(after.zoom).toBeCloseTo(before.zoom, 8);
  });

  test("is zoomed by two fingers that spread, around the place between them", async ({ page }) => {
    const session = await openTouch(page);
    const before = await readCamera(page);
    const middle = { x: 650, y: 300 };
    const under = await toWorld(page, middle);

    await slide(page, session, [{ x: 600, y: 300, id: 0 }, { x: 700, y: 300, id: 1 }], [{ x: 550, y: 300, id: 0 }, { x: 750, y: 300, id: 1 }]);

    await expect.poll(async () => (await readCamera(page)).zoom).toBeCloseTo(before.zoom * 2, 6);

    const still = await toWorld(page, middle);

    expect(still.x).toBeCloseTo(under.x, 3);
    expect(still.y).toBeCloseTo(under.y, 3);
  });

  test("is left where it is by one finger, until the hand tool is on", async ({ page }) => {
    const session = await openTouch(page);
    const before = await readCamera(page);

    await slide(page, session, [{ x: 600, y: 300, id: 0 }], [{ x: 660, y: 340, id: 0 }]);

    expect(await readCamera(page)).toEqual(before);

    await page.getByRole("button", { name: "Hand tool" }).tap();
    await expect(page.getByRole("button", { name: "Hand tool" })).toHaveAttribute("aria-pressed", "true");

    await slide(page, session, [{ x: 600, y: 300, id: 0 }], [{ x: 660, y: 340, id: 0 }]);

    await expect.poll(async () => (await readCamera(page)).x).toBeCloseTo(before.x - 60 / before.zoom, 4);
    expect((await readCamera(page)).y).toBeCloseTo(before.y - 40 / before.zoom, 4);
  });

  test("gives a guide to one finger, which moves it from a little beside its line and takes it back to the ruler, and to a pen", async ({ page }) => {
    const session = await openTouch(page);
    const { x, y } = await rulerToWindow(page, "left");

    await setTextDraws(page, []);

    const to = await canvasToWindow(page, { x: 200, y: 224 });
    const on = await canvasToWindow(page, { x: 300, y: 224 });

    await slide(page, session, [{ x, y, id: 0 }], [{ x: to.x, y, id: 0 }]);
    await expect.poll(async () => (await readGuides(page)).length).toBe(1);
    expect(Number((await readGuides(page))[0]?.slice(2))).toBeCloseTo(200, -1);

    await slide(page, session, [{ x: to.x + 8, y, id: 0 }], [{ x: on.x, y, id: 0 }]);
    await expect.poll(async () => Number((await readGuides(page))[0]?.slice(2))).toBeCloseTo(300, -1);

    await slide(page, session, [{ x: on.x, y, id: 0 }], [{ x, y, id: 0 }]);
    await expect.poll(() => readGuides(page)).toEqual([]);

    const pen = { button: "left", buttons: 1, clickCount: 1, pointerType: "pen" } as const;

    await session.send("Input.dispatchMouseEvent", { ...pen, type: "mousePressed", x, y });
    await session.send("Input.dispatchMouseEvent", { ...pen, type: "mouseMoved", x: x + 60, y });
    await session.send("Input.dispatchMouseEvent", { ...pen, type: "mouseMoved", x: to.x, y });
    await session.send("Input.dispatchMouseEvent", { ...pen, type: "mouseReleased", buttons: 0, x: to.x, y });
    await expect.poll(async () => (await readGuides(page)).length).toBe(1);
  });

  test("never scrolls or zooms the page under them", async ({ page }) => {
    const session = await openTouch(page);

    await slide(page, session, [{ x: 600, y: 300, id: 0 }, { x: 700, y: 300, id: 1 }], [{ x: 400, y: 100, id: 0 }, { x: 900, y: 500, id: 1 }]);

    expect(await page.evaluate("[window.scrollX, window.scrollY, window.visualViewport.scale]")).toEqual([0, 0, 1]);
  });

  test("selects the TextDraw a finger taps, and shows what is behind the TextDraws for a tap on the background", async ({ page }) => {
    await addTextDraw(page, "Text");

    const [textdraw] = await readTextDraws(page);
    const place = await canvasToWindow(page, { x: textdraw!.position.x + 4, y: textdraw!.position.y + 6 });
    const background = await canvasToWindow(page, { x: 40, y: 40 });

    await page.touchscreen.tap(background.x, background.y);

    expect(await readSelection(page)).toEqual([]);
    await expect(page.getByRole("complementary", { name: "Properties" }).getByText("Background", { exact: true })).toBeVisible();

    await page.touchscreen.tap(place.x, place.y);

    expect(await readSelection(page)).toEqual([textdraw!.name]);
    await expect(property(page, "Position X")).toBeVisible();
  });
});

test.describe("the tabs under a finger", () => {
  test.use({ hasTouch: true });

  test("are gone to with a tap and scrolled past with a swipe, and a finger that rests on one opens the menu of that one", async ({ page }) => {
    await openEditor(page);

    for (const name of ["First", "Second", "Third"]) {
      if (name !== "First") {
        await pickFromDocumentMenu(page, /^New project/);
      }

      await addTextDraw(page, "Text");
      await renameDocument(page, name);
    }

    await tab(page, "First").tap();
    await expect(page.getByRole("button", { name: "Document First" })).toBeVisible();

    const session = await openTouch(page);
    const { x, y } = (await tab(page, "Second").boundingBox())!;

    await slide(page, session, [{ x: x + 90, y: y + 16, id: 0 }], [{ x: x + 20, y: y + 16, id: 0 }]);
    await expect(page.getByRole("button", { name: "Document First" })).toBeVisible();

    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x + 40, y: y + 16 }] });
    await expect(page.getByRole("menu")).toBeVisible();
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(page.locator("[data-tab][aria-selected=true]")).toHaveText("Second");
    await page.getByRole("menuitem", { name: /^Close project/ }).tap();
    await expect.poll(async () => readTabs(page)).toEqual(["First", "Third"]);
  });
});
