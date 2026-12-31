import type { Page } from "@playwright/test";
import type { IPoint } from "@satd/viewport";

import { expect, test } from "@playwright/test";
import { EFont } from "@satd/model";

import { RULER_SIZE } from "../../src/core/consts/view.const.ts";
import { canvasToWindow, readSelection, readSteps, setTextDraws, tool } from "./helpers/document.helper.ts";
import { pullGuide, readGuides } from "./helpers/guide.helper.ts";
import { closeSettings, openEditor, openSettings, recordShortcut } from "./helpers/project.helper.ts";
import { readCamera, readStage, readStageCursor, toWindow, toWorld } from "./helpers/stores.helper.ts";
import { showUnits } from "./helpers/tool.helper.ts";



/**
 * @description
 * Read the zoom, in percent
 *
 * @param page - The page the editor is on
 * @returns The zoom, with no more decimals than tell one stop from another
 */
async function readZoom(page: Page): Promise<number> {
  return Math.round((await readCamera(page)).zoom * 1000) / 10;
}

/**
 * @description
 * Draw a frame on the canvas with the mouse, and leave the button down
 *
 * @param page - The page the editor is on
 * @param from - A corner of it, in the window
 * @param to - The corner across from that, in the window
 * @returns A promise that settles once the mouse is there
 */
async function drawFrame(page: Page, from: IPoint, to: IPoint): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 });
}

test.describe("the tool that zooms", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await setTextDraws(page, [{ name: "Panel", font: EFont.SPRITE, text: "LD_SPAC:white", position: { x: 200, y: 150 }, textSize: { x: 200, y: 150 } }]);
    await page.evaluate("window.__SATD__.document.getState().select(['Panel'])");
    await showUnits(page);
  });

  test("zooms in where it is clicked and out with Alt held, and what is under the pointer stays there", async ({ page }) => {
    const place = await canvasToWindow(page, { x: 220, y: 170 });
    const under = await toWorld(page, place);
    const steps = await readSteps(page);

    await tool(page, "Zoom").click();
    await expect(tool(page, "Zoom")).toHaveAttribute("aria-pressed", "true");
    await page.mouse.move(place.x, place.y);
    expect(await readStageCursor(page)).toBe("zoom-in");
    await page.mouse.click(place.x, place.y);
    expect(await readZoom(page)).toBe(150);
    await page.mouse.dblclick(place.x, place.y);
    expect(await readZoom(page)).toBe(300);

    await page.keyboard.down("Alt");
    await expect.poll(() => readStageCursor(page)).toBe("zoom-out");
    await page.mouse.click(place.x, place.y);
    await page.keyboard.up("Alt");
    await expect.poll(() => readStageCursor(page)).toBe("zoom-in");
    expect(await readZoom(page)).toBe(200);

    const still = await toWorld(page, place);

    expect(still.x).toBeCloseTo(under.x, 3);
    expect(still.y).toBeCloseTo(under.y, 3);

    // It is no change of the document, and what is selected stays so.
    expect(await readSteps(page)).toBe(steps);
    expect(await readSelection(page)).toEqual(["Panel"]);
    await expect(tool(page, "Zoom")).toHaveAttribute("aria-pressed", "true");
  });

  test("fills the view with the frame that is drawn, up to the rulers, and leaves it as it is with Escape", async ({ page }) => {
    const from = { x: 500, y: 300 };
    const to = { x: 600, y: 330 };
    const [start, end, before] = [await toWorld(page, from), await toWorld(page, to), await readCamera(page)];

    await page.keyboard.press("z");
    await drawFrame(page, from, to);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    expect(await readCamera(page)).toEqual(before);
    await expect(tool(page, "Zoom")).toHaveAttribute("aria-pressed", "true");

    await drawFrame(page, from, to);
    await page.mouse.up();

    const stage = await readStage(page);
    const [left, right] = [await toWindow(page, start), await toWindow(page, end)];

    expect(left.x - stage.x).toBeCloseTo(RULER_SIZE, 3);
    expect(right.x - stage.x).toBeCloseTo(stage.width, 3);
    expect((left.y + right.y) / 2 - stage.y).toBeCloseTo((stage.height + RULER_SIZE) / 2, 3);

    // A very small one stops at the largest zoom.
    await drawFrame(page, { x: 600, y: 300 }, { x: 604, y: 302 });
    await page.mouse.up();
    expect(await readZoom(page)).toBe(6400);
  });

  test("is there for as long as its key is held, and stays after a tap, with the key the user gave it as well", async ({ page }) => {
    const { x, y } = await canvasToWindow(page, { x: 300, y: 200 });

    await page.mouse.move(x, y);
    await page.keyboard.down("z");
    await page.mouse.click(x, y);
    await expect(tool(page, "Zoom")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.up("z");
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");
    expect(await readZoom(page)).toBe(150);

    await page.keyboard.press("z");
    await expect(tool(page, "Zoom")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("z");
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");

    await openSettings(page, "Shortcuts");
    await recordShortcut(page, "Change Z, a shortcut of Zoom tool", "q");
    await closeSettings(page);
    await page.keyboard.press("h");
    await page.keyboard.down("q");
    await drawFrame(page, { x: 500, y: 300 }, { x: 700, y: 400 });
    await page.mouse.up();
    await page.keyboard.up("q");
    await expect(tool(page, "Hand")).toHaveAttribute("aria-pressed", "true");
  });

  test("gives way to Space, the wheel and a guide out of a ruler, and goes on after them", async ({ page }) => {
    const { x, y } = await canvasToWindow(page, { x: 300, y: 200 });

    await page.keyboard.press("z");
    await page.mouse.move(x, y);
    await page.keyboard.down("Space");
    expect(await readStageCursor(page)).toBe("grab");
    await drawFrame(page, { x, y }, { x: x + 40, y: y + 30 });
    await page.mouse.up();
    await page.keyboard.up("Space");
    expect(await readZoom(page)).toBe(100);

    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -100);
    await page.keyboard.up("Control");
    await expect.poll(() => readZoom(page)).toBeGreaterThan(100);

    await showUnits(page);
    await pullGuide(page, "left", { x: 320, y: 200 });
    expect(await readGuides(page)).toHaveLength(1);
    expect(await readZoom(page)).toBe(100);
    await expect(tool(page, "Zoom")).toHaveAttribute("aria-pressed", "true");

    await page.keyboard.press("Escape");
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");
    expect(await readGuides(page)).toHaveLength(1);
  });

  test("says what it does in the status bar, in the place of what is selected", async ({ page }) => {
    const status = page.locator("[data-slot=tool-status]");

    await page.keyboard.press("z");
    await expect(status).toContainText("Click to zoom in there.");
    await expect(status).toContainText("and click to zoom out, drag to fill the view with a frame.");
    await page.keyboard.press("v");
    await expect(status).toHaveCount(0);
  });
});

test.describe("the tool that zooms under a finger", () => {
  test.use({ hasTouch: true });

  test("zooms in where it taps, and to the frame it slides", async ({ page }) => {
    await openEditor(page);
    await showUnits(page);
    await tool(page, "Zoom").click();
    await page.touchscreen.tap(600, 300);
    await expect.poll(() => readZoom(page)).toBe(150);

    const session = await page.context().newCDPSession(page);
    const send = async (type: "touchEnd" | "touchMove" | "touchStart", at?: IPoint): Promise<void> => {
      await session.send("Input.dispatchTouchEvent", { type, touchPoints: at === undefined ? [] : [at] });
    };
    const start = await toWorld(page, { x: 500, y: 300 });

    await send("touchStart", { x: 500, y: 300 });

    for (let step = 1; step <= 6; step++) {
      await send("touchMove", { x: 500 + step * 20, y: 300 + step * 5 });
    }

    await send("touchEnd");
    await expect.poll(() => readZoom(page)).toBeGreaterThan(600);
    expect((await toWindow(page, start)).x - (await readStage(page)).x).toBeCloseTo(RULER_SIZE, 1);
  });
});
