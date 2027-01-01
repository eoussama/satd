import type { Page } from "@playwright/test";
import type { IPoint } from "@satd/viewport";

import { expect, test } from "@playwright/test";

import { addTextDraw, canvasToWindow, property, readSelection, readTextDraws, setTextDraws, tool } from "./helpers/document.helper.ts";
import { findScreen, readPixels } from "./helpers/pixels.helper.ts";
import { readCamera, readPosition, readScreen, readStage, readStageCursor, toWindow, toWorld } from "./helpers/stores.helper.ts";



// What the rulers cover of the stage and what a fit leaves free around the screen, in CSS pixels: RULER_SIZE and FIT_PADDING.
const RULER = 20;
const PADDING = 32;

/**
 * @description
 * Drag the mouse over the stage
 *
 * @param page - The page the editor is on
 * @param from - Where the button goes down, in the window
 * @param from.x - Its distance from the left of the window
 * @param from.y - Its distance from the top of the window
 * @param distance - How far the pointer goes before the button is released
 * @param distance.x - How far to the right
 * @param distance.y - How far down
 * @param button - The button to drag with
 * @returns A promise that settles once the button is released
 */
async function drag(page: Page, from: { x: number; y: number }, distance: { x: number; y: number }, button: "left" | "middle" = "left"): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down({ button });
  await page.mouse.move(from.x + distance.x, from.y + distance.y, { steps: 6 });
  await page.mouse.up({ button });
}

test.describe("the canvas", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
  });

  test.describe("a click", () => {
    test("on the background shows the properties of the document, with what is behind the TextDraws", async ({ page }) => {
      const panel = page.getByRole("complementary", { name: "Properties" });
      const background = await canvasToWindow(page, { x: 40, y: 40 });

      await addTextDraw(page);
      await expect(property(page, "Position X")).toBeVisible();

      await page.mouse.click(background.x, background.y);

      expect(await readSelection(page)).toEqual([]);
      await expect(property(page, "Position X")).toBeHidden();
      await expect(panel.getByText("Background", { exact: true })).toBeVisible();
    });

    test("beside the game's screen shows them too", async ({ page }) => {
      const beside = await canvasToWindow(page, { x: 320, y: 458 });

      await addTextDraw(page);
      await page.mouse.click(beside.x, beside.y);

      expect(await readSelection(page)).toEqual([]);
    });

    test("on a TextDraw selects it", async ({ page }) => {
      await addTextDraw(page);

      const [textdraw] = await readTextDraws(page);
      const place = await canvasToWindow(page, { x: textdraw!.position.x + 4, y: textdraw!.position.y + 6 });
      const background = await canvasToWindow(page, { x: 40, y: 40 });

      await page.mouse.click(background.x, background.y);

      expect(await readSelection(page)).toEqual([]);

      await page.mouse.click(place.x, place.y);

      expect(await readSelection(page)).toEqual([textdraw!.name]);
      await expect(property(page, "Position X")).toBeVisible();
    });

    test("keeps what was typed in a field for the TextDraw it was typed for", async ({ page }) => {
      const background = await canvasToWindow(page, { x: 40, y: 40 });

      await addTextDraw(page);
      await property(page, "Position X").fill("77");
      await page.mouse.click(background.x, background.y);

      expect((await readTextDraws(page))[0]!.position.x).toBe(77);
      expect(await readSelection(page)).toEqual([]);
    });

    test("is not made by panning, or on a ruler", async ({ page }) => {
      const background = await canvasToWindow(page, { x: 40, y: 40 });
      const stage = await readStage(page);

      await addTextDraw(page);

      const selection = await readSelection(page);

      expect(selection).toHaveLength(1);

      await drag(page, background, { x: 0, y: 0 }, "middle");
      await page.mouse.click(stage.x + stage.width / 2, stage.y + RULER / 2);
      await page.keyboard.down("Space");
      await page.mouse.click(background.x, background.y);
      await page.keyboard.up("Space");

      expect(await readSelection(page)).toEqual(selection);
    });
  });

  test("opens with the game's screen at 1920 by 1080, fitted in the stage clear of the rulers", async ({ page }) => {
    const [camera, stage, screen] = await Promise.all([readCamera(page), readStage(page), readScreen(page)]);
    const corner = await toWindow(page, { x: 0, y: 0 });
    const far = await toWindow(page, { x: screen.width, y: screen.height });

    expect(screen).toEqual({ width: 1920, height: 1080 });
    expect(stage).toEqual(await page.getByRole("main").boundingBox());

    // The window of the tests leaves a stage that is taller than the screen: the screen is as wide as it can be.
    expect(corner.x).toBeCloseTo(stage.x + RULER + PADDING, 6);
    expect(far.x).toBeCloseTo(stage.x + stage.width - PADDING, 6);
    expect((corner.y + far.y) / 2).toBeCloseTo(stage.y + (stage.height + RULER) / 2, 6);
    expect(camera.zoom).toBeCloseTo((stage.width - RULER - PADDING * 2) / 1920, 10);
  });

  for (const size of [{ width: 1440, height: 900 }, { width: 1600, height: 500 }]) {
    test(`draws the game's screen where a fit puts it, to the pixel, in a window of ${size.width} by ${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);

      // The stage is measured again a frame after the window changes, and fitted once it is.
      await expect.poll(() => readStage(page)).toEqual(await page.getByRole("main").boundingBox());
      await page.keyboard.press("Shift+1");

      const stage = await readStage(page);
      const room = { width: stage.width - RULER - PADDING * 2, height: stage.height - RULER - PADDING * 2 };
      const zoom = Math.min(room.width / 1920, room.height / 1080);
      const expected = {
        x: RULER + PADDING + (room.width - 1920 * zoom) / 2,
        y: RULER + PADDING + (room.height - 1080 * zoom) / 2,
        width: 1920 * zoom,
        height: 1080 * zoom,
      };

      await expect.poll(async () => (await readCamera(page)).zoom).toBeCloseTo(zoom, 10);

      // The pixels of the canvas are the ones of the window here, one for one, and the screen is the black among them.
      const drawn = await findScreen(page, { x: stage.width / 2, y: stage.height / 2 });

      expect(Math.abs(drawn.x - expected.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(drawn.y - expected.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(drawn.width - expected.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(drawn.height - expected.height)).toBeLessThanOrEqual(1);
      expect(drawn.width / drawn.height).toBeCloseTo(1920 / 1080, 2);

      // Whichever axis the stage is short on, the screen fills it but for the room a fit leaves.
      expect(Math.min(drawn.x - RULER - PADDING, drawn.y - RULER - PADDING)).toBeLessThanOrEqual(1);
    });
  }

  test.describe("the wheel", () => {
    test("pans the canvas up and down, and sideways", async ({ page }) => {
      const before = await readCamera(page);

      await page.mouse.move(640, 360);
      await page.mouse.wheel(0, 120);

      await expect.poll(async () => (await readCamera(page)).y).toBeCloseTo(before.y + 120 / before.zoom, 6);

      await page.mouse.wheel(-45, 0);

      await expect.poll(async () => (await readCamera(page)).x).toBeCloseTo(before.x - 45 / before.zoom, 6);
      expect((await readCamera(page)).zoom).toBe(before.zoom);
    });

    test("pans sideways with Shift held", async ({ page }) => {
      const before = await readCamera(page);

      await page.mouse.move(640, 360);
      await page.keyboard.down("Shift");
      await page.mouse.wheel(0, 100);

      await expect.poll(async () => (await readCamera(page)).x).toBeCloseTo(before.x + 100 / before.zoom, 6);
      await page.keyboard.up("Shift");

      expect((await readCamera(page)).y).toBe(before.y);
    });

    test("zooms with Control held, and keeps what is under the pointer under it", async ({ page }) => {
      const pointer = { x: 700, y: 300 };
      const before = await readCamera(page);
      const under = await toWorld(page, pointer);

      await page.mouse.move(pointer.x, pointer.y);
      await page.keyboard.down("Control");
      await page.mouse.wheel(0, -100);
      await expect.poll(async () => (await readCamera(page)).zoom).toBeCloseTo(before.zoom * Math.exp(0.2), 8);
      await page.mouse.wheel(0, -100);
      await expect.poll(async () => (await readCamera(page)).zoom).toBeCloseTo(before.zoom * Math.exp(0.4), 8);

      const still = await toWorld(page, pointer);

      expect(still.x).toBeCloseTo(under.x, 4);
      expect(still.y).toBeCloseTo(under.y, 4);

      await page.mouse.wheel(0, 200);
      await expect.poll(async () => (await readCamera(page)).zoom).toBeCloseTo(before.zoom * Math.exp(0.2), 8);
      await page.keyboard.up("Control");
    });

    test("zooms nothing off the stage, where a pinch would have zoomed the whole interface", async ({ page }) => {
      const before = await readCamera(page);

      // Whatever hears the wheel last tells whether the browser was kept from acting on it.
      await page.evaluate("window.addEventListener('wheel', event => void (window.__kept = event.defaultPrevented))");
      await page.mouse.move(1100, 300);
      await page.keyboard.down("Control");
      await page.mouse.wheel(0, -100);
      await page.keyboard.up("Control");

      await expect.poll(() => page.evaluate("window.__kept")).toBe(true);
      expect(await readCamera(page)).toEqual(before);
      expect(await page.evaluate("[window.visualViewport.scale, window.devicePixelRatio]")).toEqual([1, 1]);

      // A wheel that only scrolls is left to the panel it is turned over.
      await page.mouse.wheel(0, 100);

      await expect.poll(() => page.evaluate("window.__kept")).toBe(false);
    });

    test("never scrolls the page, however far it turns", async ({ page }) => {
      await page.mouse.move(640, 360);
      await page.mouse.wheel(4000, 4000);
      await expect.poll(async () => (await readCamera(page)).y).toBeGreaterThan(4000);

      expect(await page.evaluate("[window.scrollX, window.scrollY, document.documentElement.scrollTop]")).toEqual([0, 0, 0]);
    });
  });

  test.describe("a drag", () => {
    test("pans with the middle button, a closed hand for as long as it is held", async ({ page }) => {
      const before = await readCamera(page);

      await page.mouse.move(640, 360);
      await page.mouse.down({ button: "middle" });

      expect(await readStageCursor(page)).toBe("grabbing");

      await page.mouse.move(700, 320, { steps: 5 });
      await page.mouse.up({ button: "middle" });

      const after = await readCamera(page);

      expect(after.x).toBeCloseTo(before.x - 60 / before.zoom, 6);
      expect(after.y).toBeCloseTo(before.y + 40 / before.zoom, 6);
      expect(await readStageCursor(page)).toBe("auto");
    });

    test("goes on when the pointer leaves the stage, which keeps it until the button is released", async ({ page }) => {
      const before = await readCamera(page);

      await page.mouse.move(640, 360);
      await page.mouse.down({ button: "middle" });
      await page.mouse.move(60, 20, { steps: 5 });

      const during = await readCamera(page);

      expect(during.x).toBeCloseTo(before.x + 580 / before.zoom, 6);
      expect(during.y).toBeCloseTo(before.y + 340 / before.zoom, 6);

      await page.mouse.up({ button: "middle" });
    });

    test("keeps what was grabbed under the pointer when the side panel closes in the middle of it", async ({ page }) => {
      await page.mouse.move(640, 360);
      await page.mouse.down({ button: "middle" });
      await page.mouse.move(660, 380, { steps: 2 });

      const grabbed = await toWorld(page, { x: 660, y: 380 });

      // The stage is wider from here on, and the pointer has not moved.
      await page.keyboard.press("ControlOrMeta+b");
      await expect.poll(async () => (await readStage(page)).width).toBe(1280 - 44);
      await page.mouse.move(700, 400, { steps: 4 });

      const under = await toWorld(page, { x: 700, y: 400 });

      expect(under.x).toBeCloseTo(grabbed.x, 6);
      expect(under.y).toBeCloseTo(grabbed.y, 6);

      await page.mouse.up({ button: "middle" });
    });

    test("pans with Space held, an open hand before the drag and a closed one during it", async ({ page }) => {
      const before = await readCamera(page);

      await page.mouse.move(640, 360);
      await page.keyboard.down("Space");

      expect(await readStageCursor(page)).toBe("grab");

      await page.mouse.down();

      expect(await readStageCursor(page)).toBe("grabbing");

      await page.mouse.move(600, 420, { steps: 5 });
      await page.mouse.up();
      await page.keyboard.up("Space");

      const after = await readCamera(page);

      expect(after.x).toBeCloseTo(before.x + 40 / before.zoom, 6);
      expect(after.y).toBeCloseTo(before.y - 60 / before.zoom, 6);
      expect(await readStageCursor(page)).toBe("auto");
    });

    test("pans with Space after a button of the top bar was clicked, and does not click it again", async ({ page }) => {
      await tool(page, "Hand").click();
      await tool(page, "Hand").click();
      await expect(tool(page, "Hand")).toHaveAttribute("aria-pressed", "false");

      const before = await readCamera(page);

      await page.keyboard.down("Space");
      await drag(page, { x: 640, y: 360 }, { x: 50, y: 0 });
      await page.keyboard.up("Space");

      expect((await readCamera(page)).x).toBeCloseTo(before.x - 50 / before.zoom, 6);
      await expect(tool(page, "Hand")).toHaveAttribute("aria-pressed", "false");
    });

    test("takes Space for the hand alone over the canvas, and never presses the button a click left the focus on", async ({ page }) => {
      const hand = tool(page, "Hand");

      await hand.click();
      await expect(hand).toBeFocused();
      await page.mouse.move(640, 360);
      await page.keyboard.down("Space");

      expect(await readStageCursor(page)).toBe("grab");

      await page.keyboard.up("Space");

      await expect(hand).toHaveAttribute("aria-pressed", "true");

      // A menu gives the focus back to its button when it closes, which Space would open again.
      // The menu is waited for before it is closed: a key pressed before it shows closes nothing.
      await page.getByRole("button", { name: "View", exact: true }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toBeHidden();
      await expect(page.getByRole("button", { name: "View", exact: true })).toBeFocused();
      await page.keyboard.press("Space");

      await expect(page.getByRole("menu")).toBeHidden();
    });

    test("leaves Space to the button the keyboard brought the focus to, which it presses", async ({ page }) => {
      const hand = tool(page, "Hand");

      await tool(page, "Select").focus();
      await page.keyboard.press("ArrowDown");
      await expect(hand).toBeFocused();
      await page.mouse.move(640, 360);
      await page.keyboard.press("Space");

      await expect(hand).toHaveAttribute("aria-pressed", "true");
      expect(await readStageCursor(page)).toBe("grab");

      await page.keyboard.press("Space");

      await expect(hand).toHaveAttribute("aria-pressed", "false");
    });

    test("leaves the canvas where it is with the main button alone", async ({ page }) => {
      const before = await readCamera(page);

      await drag(page, { x: 640, y: 360 }, { x: 80, y: 50 });

      expect(await readCamera(page)).toEqual(before);
    });

    test("selects no text and drags nothing of the page", async ({ page }) => {
      await drag(page, { x: 300, y: 200 }, { x: 500, y: 300 }, "middle");
      await drag(page, { x: 300, y: 200 }, { x: 500, y: 300 });

      expect(await page.evaluate("String(window.getSelection())")).toBe("");
    });
  });

  test.describe("the hand tool", () => {
    test("is turned on with H or from the top bar, and pans with a drag of the main button", async ({ page }) => {
      const hand = tool(page, "Hand");
      const before = await readCamera(page);

      await page.keyboard.press("h");

      await expect(hand).toHaveAttribute("aria-pressed", "true");
      expect(await readStageCursor(page)).toBe("grab");

      await drag(page, { x: 640, y: 360 }, { x: -70, y: 30 });

      const after = await readCamera(page);

      expect(after.x).toBeCloseTo(before.x + 70 / before.zoom, 6);
      expect(after.y).toBeCloseTo(before.y - 30 / before.zoom, 6);

      await hand.click();

      await expect(hand).toHaveAttribute("aria-pressed", "false");
      expect(await readStageCursor(page)).toBe("auto");

      await drag(page, { x: 640, y: 360 }, { x: 80, y: 50 });

      expect(await readCamera(page)).toEqual(after);
    });

    test("is named in a tooltip, with its shortcut", async ({ page }) => {
      await tool(page, "Hand").hover();

      await expect(page.getByText(/^HandH$/)).toBeVisible();
    });
  });

  test.describe("the zoom shortcuts", () => {
    test("step in and out through the stops, around the middle of the view", async ({ page }) => {
      const stage = await readStage(page);
      const middle = { x: stage.x + (stage.width + RULER) / 2, y: stage.y + (stage.height + RULER) / 2 };
      const under = await toWorld(page, middle);

      await page.keyboard.press("ControlOrMeta+=");
      await expect.poll(async () => (await readCamera(page)).zoom).toBe(0.5);

      await page.keyboard.press("ControlOrMeta+Shift+Equal");
      await expect.poll(async () => (await readCamera(page)).zoom).toBe(0.75);

      await page.keyboard.press("ControlOrMeta+-");
      await page.keyboard.press("ControlOrMeta+-");
      await expect.poll(async () => (await readCamera(page)).zoom).toBe(0.25);

      const still = await toWorld(page, middle);

      expect(still.x).toBeCloseTo(under.x, 4);
      expect(still.y).toBeCloseTo(under.y, 4);
    });

    test("go to 100%, and back to the fit the editor opened with", async ({ page }) => {
      const fitted = await readCamera(page);

      await page.keyboard.press("ControlOrMeta+0");
      await expect.poll(async () => (await readCamera(page)).zoom).toBe(1);

      const actual = await readCamera(page);

      await page.mouse.move(640, 360);
      await page.mouse.wheel(300, 200);
      await expect.poll(async () => (await readCamera(page)).x).toBeCloseTo(actual.x + 300, 6);
      await page.keyboard.press("Shift+1");

      await expect.poll(() => readCamera(page)).toEqual(fitted);
    });

    test("fit the selection, once there is one", async ({ page }) => {
      const fitted = await readCamera(page);

      await page.keyboard.press("Shift+2");

      expect(await readCamera(page)).toEqual(fitted);

      await addTextDraw(page);
      await page.keyboard.press("Shift+2");
      await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThan(fitted.zoom);

      // The new TextDraw is wider than it is tall: its left edge is where a fit starts, and so is its position.
      const [stage, position] = await Promise.all([readStage(page), readPosition(page, 0)]);
      const corner = await toWindow(page, { x: position.x * 1920 / 640, y: position.y * 1080 / 448 });

      expect(corner.x).toBeCloseTo(stage.x + RULER + PADDING, 4);
      expect(corner.y).toBeGreaterThan(stage.y + RULER + PADDING);
      expect(corner.y).toBeLessThan(stage.y + stage.height / 2 + RULER);
    });

    test("keep the browser from zooming the interface, even in a field", async ({ page }) => {
      const ratio = await page.evaluate("window.devicePixelRatio");

      await page.getByRole("textbox", { name: "Zoom" }).click();
      await page.keyboard.press("ControlOrMeta+=");
      await page.keyboard.press("ControlOrMeta+=");

      await expect.poll(async () => (await readCamera(page)).zoom).toBe(0.75);
      expect(await page.evaluate("window.devicePixelRatio")).toBe(ratio);
      expect(await page.evaluate("window.innerWidth")).toBe(1280);
    });
  });

  test.describe("what it shows", () => {
    test("stays where it is in the window when the side panel closes, and the stage shows more of the canvas", async ({ page }) => {
      const before = await toWindow(page, { x: 0, y: 0 });
      const { zoom } = await readCamera(page);

      await page.getByRole("button", { name: "Toggle side panel" }).click();
      await expect.poll(async () => (await readStage(page)).width).toBe(1280 - 44);

      const after = await toWindow(page, { x: 0, y: 0 });

      expect(after.x).toBeCloseTo(before.x, 6);
      expect(after.y).toBeCloseTo(before.y, 6);
      expect((await readCamera(page)).zoom).toBe(zoom);

      // The pixels agree: the corner of the black screen is where it was in the window.
      const stage = await readStage(page);
      const drawn = await findScreen(page, { x: before.x - stage.x + 100, y: before.y - stage.y + 100 });

      expect(Math.abs(drawn.x - (before.x - stage.x))).toBeLessThanOrEqual(1);
      expect(Math.abs(drawn.y - (before.y - stage.y))).toBeLessThanOrEqual(1);
    });

    test("keeps its view through a window too small to leave the stage any room", async ({ page }) => {
      const height = (): Promise<number> => page.evaluate<number>("document.querySelector('canvas[data-layer=\"content\"]').height");

      await page.mouse.move(640, 360);
      await page.keyboard.down("Control");
      await page.mouse.wheel(0, -300);
      await page.keyboard.up("Control");

      const before = await readCamera(page);

      await page.setViewportSize({ width: 320, height: 60 });
      await expect.poll(height).toBe(0);
      await page.setViewportSize({ width: 1280, height: 720 });
      await expect.poll(height).toBeGreaterThan(0);

      expect(await readCamera(page)).toEqual(before);
    });

    test("is drawn anew, as sharp, when the display gives a pixel twice the device pixels and the window stays as large", async ({ page }) => {
      const size = (): Promise<Array<number>> => page.evaluate<Array<number>>("[...document.querySelectorAll('main canvas:not([data-layer=client])')].flatMap(canvas => [canvas.width, canvas.height])");
      const stage = await readStage(page);
      const corner = await toWindow(page, { x: 0, y: 0 });
      const session = await page.context().newCDPSession(page);

      // The stage has three canvases, one over the other: the content, the game view and the overlay. A fourth has no size while nothing of SA-MP shows.
      expect(await size()).toEqual(Array.from({ length: 3 }, () => [stage.width, stage.height]).flat());

      // The developer tools stand in for a display twice as dense, in a window of the same size, and tell the page of no change:
      // the canvases are sized for it in the first frame they draw, which the pointer coming over the stage asks for.
      await session.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 2, mobile: false });
      await page.mouse.move(640, 360);
      await expect.poll(size).toEqual(Array.from({ length: 3 }, () => [stage.width * 2, stage.height * 2]).flat());

      // The corner of the black screen is where it was in the window, which is twice as many pixels into the canvas.
      const drawn = await findScreen(page, { x: (corner.x - stage.x) * 2 + 200, y: (corner.y - stage.y) * 2 + 200 });

      expect(Math.abs(drawn.x - (corner.x - stage.x) * 2)).toBeLessThanOrEqual(1);
      expect(Math.abs(drawn.y - (corner.y - stage.y) * 2)).toBeLessThanOrEqual(1);
    });

    test("draws the TextDraws of the document in outline, where they are placed", async ({ page }) => {
      const [stage, center] = await Promise.all([readStage(page), toWindow(page, { x: 960, y: 540 })]);
      const middle = { x: Math.round(center.x - stage.x) - 60, y: Math.round(center.y - stage.y) - 20, width: 120, height: 40 };
      const lit = (pixels: Array<number>): number => pixels.filter((value, index) => index % 4 !== 3 && value > 0).length;

      // An empty document leaves the middle of the screen black.
      expect(lit(await readPixels(page, "content", middle))).toBe(0);

      await addTextDraw(page);

      expect(lit(await readPixels(page, "content", middle))).toBeGreaterThan(0);

      await page.keyboard.press("ControlOrMeta+z");

      expect(lit(await readPixels(page, "content", middle))).toBe(0);
    });

    test("draws the words a code colors in that color, and a text past the edge with the letters the game draws, as wide as they are on it", async ({ page }) => {
      await setTextDraws(page, [
        { name: "Price", text: "OO~r~OO~n~OO", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 }, textSize: { x: 600, y: 0 }, outline: 0, shadow: 0 },
        { name: "Whole", text: "HHHHHHHH", position: { x: 100, y: 200 }, letterSize: { x: 1, y: 4 }, textSize: { x: 1280, y: 0 }, outline: 0, shadow: 0 },
        { name: "Edge", text: "HHHHHHHH", position: { x: 560, y: 300 }, letterSize: { x: 1, y: 4 }, textSize: { x: 1280, y: 0 }, outline: 0, shadow: 0 },
      ]);

      const stage = await readStage(page);

      /**
       * @description
       * Count the pixels of two kinds in a band of the canvas: those of a red and those as light as the quiet color of every text
       *
       * @param from - Where the band starts, in canvas units
       * @param to - Where it ends
       * @returns How many there are of each
       */
      const count = async (from: IPoint, to: IPoint): Promise<readonly [red: number, light: number]> => {
        const [start, end] = [await canvasToWindow(page, from), await canvasToWindow(page, to)];
        const pixels = await readPixels(page, "content", { x: Math.round(start.x - stage.x), y: Math.round(start.y - stage.y), width: Math.round(end.x - start.x), height: Math.round(end.y - start.y) });
        const counts: [number, number] = [0, 0];

        for (let index = 0; index < pixels.length; index += 4) {
          const [red = 0, green = 0, blue = 0] = pixels.slice(index, index + 3);

          counts[0] += red > 140 && green < 60 && blue < 60 ? 1 : 0;
          counts[1] += red > 200 && green > 200 && blue > 200 ? 1 : 0;
        }

        return counts;
      };

      const first = await count({ x: 90, y: 101 }, { x: 400, y: 136 });
      const second = await count({ x: 90, y: 138 }, { x: 400, y: 172 });

      // The first line is half of each, and the second goes on in the color the first ends in.
      expect(Math.min(...first)).toBeGreaterThan(20);
      expect(second[0]).toBeGreaterThan(20);
      expect(second[1]).toBe(0);

      /**
       * @description
       * Count the strokes of the letters along a row of the canvas
       *
       * @param from - Where the row starts, in canvas units
       * @returns How many there are in 80 units
       */
      const countStrokes = async (from: IPoint): Promise<number> => {
        const [start, end] = [await canvasToWindow(page, from), await canvasToWindow(page, { x: from.x + 80, y: from.y })];
        const row = await readPixels(page, "content", { x: Math.round(start.x - stage.x), y: Math.round(start.y - stage.y), width: Math.round(end.x - start.x), height: 1 });
        const lit = row.filter((_, index) => index % 4 === 0).map(value => value > 150);

        return lit.filter((isLit, index) => isLit && lit[index - 1] !== true).length;
      };

      // As many as in the same room of a line that is there whole. With all eight letters squeezed into it there would be all of theirs.
      const whole = await countStrokes({ x: 102, y: 214 });

      expect(whole).toBeGreaterThan(3);
      expect(Math.abs(await countStrokes({ x: 562, y: 314 }) - whole)).toBeLessThanOrEqual(1);
    });

    test("is drawn again only when something it shows changes: nothing asks for a frame while the editor is idle", async ({ page }) => {
      // Every frame the page asks for from here on is counted.
      await page.evaluate(`(() => {
        const request = window.requestAnimationFrame.bind(window);

        window.__frames = 0;
        window.requestAnimationFrame = (callback) => {
          window.__frames += 1;

          return request(callback);
        };
      })()`);
      await page.waitForTimeout(400);

      expect(await page.evaluate("window.__frames")).toBe(0);

      // The pointer coming over the stage moves the marks on the rulers: one frame, and no more after it.
      await page.mouse.move(640, 360);
      await expect.poll(() => page.evaluate("window.__frames")).toBe(1);

      // One turn of the wheel is one frame.
      await page.mouse.wheel(0, 10);
      await expect.poll(() => page.evaluate("window.__frames")).toBe(2);

      // Twenty turns that come before the next frame are drawn together, in that one frame.
      await page.evaluate(`(() => {
        for (let turn = 0; turn < 20; turn++) {
          document.querySelector("[data-slot=canvas]").dispatchEvent(new WheelEvent("wheel", { deltaY: 10, clientX: 640, clientY: 360, bubbles: true, cancelable: true }));
        }
      })()`);
      await expect.poll(() => page.evaluate("window.__frames")).toBe(3);
      await page.waitForTimeout(400);

      expect(await page.evaluate("window.__frames")).toBe(3);
    });
  });
});
