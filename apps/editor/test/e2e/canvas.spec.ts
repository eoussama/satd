import { expect, test } from "@playwright/test";

import { findScreen } from "./helpers/pixels.helper.ts";
import { readCamera, readScreen, readStage, toWindow } from "./helpers/stores.helper.ts";



// What the rulers cover of the stage and what a fit leaves free around the screen, in CSS pixels: RULER_SIZE and FIT_PADDING.
const RULER = 20;
const PADDING = 32;

test.describe("the canvas", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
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
});
