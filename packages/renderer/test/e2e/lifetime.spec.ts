import { expect, test } from "@playwright/test";



test.describe("the lifetime of the renderer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => "harness" in window);
  });

  test("does not say a screen is painted when its context is taken away in the middle of the paint", async ({ page }) => {
    const outcome = await page.evaluate(() => window.harness.lose());

    expect(outcome.midway).toBe("context-lost");
  });

  test("refuses to draw while its context is lost, and until it is restored once the context is back", async ({ page }) => {
    const outcome = await page.evaluate(() => window.harness.lose());

    expect(outcome.whileLost).toEqual(["context-lost", "context-lost", "context-lost", "context-lost", "context-lost"]);
    expect(outcome.beforeRestore).toBe("context-lost");
    expect(outcome.restored).toBe("undefined");
  });

  test("comes back with its screens at their size and nothing else: no texture, and no pixel of a screen", async ({ page }) => {
    const outcome = await page.evaluate(() => window.harness.lose());

    // The scene paints a glyph and eleven sprites, which all need a texture.
    expect(outcome.skippedWithoutTextures).toBe(12);
    expect(outcome.keptPixels).toBe(0);
  });

  test("draws the same pixels as before once its textures are uploaded again and its screens painted again", async ({ page }) => {
    const outcome = await page.evaluate(() => window.harness.lose());

    expect(outcome.afterwards.channels).toBe(96 * 64 * 4);
    expect(outcome.afterwards.differing).toBe(0);
    expect(outcome.shownAfterwards.differing).toBe(0);
  });

  test("gives a screen another resolution, at which it holds nothing until it is painted again", async ({ page }) => {
    const outcome = await page.evaluate(() => window.harness.resize());

    expect(outcome.size).toEqual([160, 120]);
    expect(outcome.keptPixels).toBe(0);
    expect(outcome.afterwards.most).toBeLessThanOrEqual(1);
    expect(outcome.afterwards.differing).toBeLessThanOrEqual(2);
    expect(outcome.changedBySameSize).toBe(0);
  });

  test("refuses a texture and a screen that are larger than its context takes, and draws what is as large as it takes", async ({ page }) => {
    const outcome = await page.evaluate(() => window.harness.exhaust());

    expect(outcome.textureSize).toBeGreaterThanOrEqual(2048);
    expect(outcome.screenWidth).toBeGreaterThanOrEqual(2048);
    expect(outcome.wideTexture).toBe("texture-too-large");
    expect(outcome.wideScreen).toBe("screen-too-large");
    expect(outcome.widestScreen).toBe("undefined");
  });

  test("draws on the drawing buffer the browser gives a canvas that is asked to be larger than its context takes", async ({ page }) => {
    const { screenWidth, wideCanvas: [width, error] } = await page.evaluate(() => window.harness.exhaust());

    expect(width).toBeLessThanOrEqual(screenWidth);
    expect(error).toBe("undefined");
  });

  test("refuses everything once it is disposed of", async ({ page }) => {
    const outcome = await page.evaluate(() => window.harness.exhaust());

    expect(outcome.onceDisposed).toEqual(["disposed", "disposed", "disposed", "disposed", "disposed"]);
  });
});
