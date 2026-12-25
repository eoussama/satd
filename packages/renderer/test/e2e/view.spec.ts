import type { IComparison, IViewCase, IViewOutcome } from "../browser/harness.type.ts";

import { expect, test } from "@playwright/test";



/**
 * @description
 * A view of nothing in particular: a viewport of 480 by 270 screen pixels that are device pixels,
 * a dark background, no checkerboard and no grid. Each test says what it shows and from where.
 */
const PLAIN: Omit<IViewCase, "screens" | "camera"> = {
  viewport: { width: 480, height: 270 },
  ratio: 1,
  background: 0x101418FF,
  checkerboard: null,
  grid: null,
  enlargement: null,
};

/**
 * @description
 * Say how two pictures compare, with the count of what differs and where
 *
 * @param comparison - How the two compare
 * @returns The count of differing channels and pixels, the most any differs by, and the first places
 */
function report(comparison: IComparison): string {
  const places = comparison.places.map(place => `(${place.x}, ${place.y}) expected ${place.software.join(" ")} drawn ${place.renderer.join(" ")}`);

  return [`${comparison.differing} of ${comparison.channels} channels differ, in ${comparison.pixels} pixels, by ${comparison.most} at most`, ...places].join("\n");
}

/**
 * @description
 * The most channels of a view may come out one level off, as a share of all its channels, when the view is not made
 * to land on halves: a graphics card weighs in floats of 32 bits where the tests have doubles
 */
const SHARE_OFF = 1e-4;

/**
 * @description
 * Hold the canvas of a view to the arithmetic of its shader worked out in doubles: every channel within one level.
 * A view at a zoom and a place that are round numbers lands on halves again and again, which a graphics card
 * rounds either way. One at numbers that are not round does not, and all but a few of its channels are equal.
 *
 * @param outcome - What drawing the view gave
 * @param isRound - Whether the view is at round numbers
 */
function expectShown(outcome: IViewOutcome, isRound: boolean = false): void {
  expect(outcome.drawn, "the view shows something").toBeGreaterThan(0);
  expect(outcome.most, report(outcome)).toBeLessThanOrEqual(1);
  expect(outcome.differing / outcome.channels, report(outcome)).toBeLessThanOrEqual(isRound ? 1 : SHARE_OFF);
}

test.describe("a screen shown by the renderer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => "harness" in window);
  });

  test("is copied pixel for pixel at 100%, where the camera puts it", async ({ page }) => {
    const outcome = await page.evaluate(view => window.harness.view(view), {
      ...PLAIN,
      screens: [{ scene: "text-640x448", rect: { x: 0, y: 0, width: 640, height: 448 } }],
      camera: { x: -20, y: -10, zoom: 1 },
      enlargement: { scale: 1, left: 20, top: 10 },
    } satisfies IViewCase);

    expectShown(outcome);
    expect(outcome.enlarged?.differing, report(outcome.enlarged ?? outcome)).toBe(0);
  });

  test("shows every pixel as a clean square of 4 by 4 at 400%, moved onto the nearest device pixel", async ({ page }) => {
    const outcome = await page.evaluate(view => window.harness.view(view), {
      ...PLAIN,
      screens: [{ scene: "sprite-blending", rect: { x: 0, y: 0, width: 96, height: 64 } }],
      // The camera puts the screen 40.4 device pixels left of the canvas and 21.2 above it.
      camera: { x: 10.1, y: 5.3, zoom: 4 },
      enlargement: { scale: 4, left: -40, top: -21 },
    } satisfies IViewCase);

    expectShown(outcome);
    expect(outcome.enlarged?.differing, report(outcome.enlarged ?? outcome)).toBe(0);
  });

  test("shows every pixel as a clean square of 16 by 16 at 800% on a display of two device pixels a screen pixel", async ({ page }) => {
    const outcome = await page.evaluate(view => window.harness.view(view), {
      ...PLAIN,
      viewport: { width: 240, height: 135 },
      ratio: 2,
      screens: [{ scene: "sprite-blending", rect: { x: 0, y: 0, width: 96, height: 64 } }],
      camera: { x: 3.26, y: 1.49, zoom: 8 },
      enlargement: { scale: 16, left: -52, top: -24 },
    } satisfies IViewCase);

    expect([outcome.width, outcome.height]).toEqual([480, 270]);
    expectShown(outcome);
    expect(outcome.enlarged?.differing, report(outcome.enlarged ?? outcome)).toBe(0);
  });

  test("moves a screen that lands exactly halfway between two device pixels onto the one before it, across and down alike", async ({ page }) => {
    // Each of the first three cameras puts the screen 2.5 device pixels right of the corner of the canvas and 1.5 below it,
    // and the last one as far left of it and above it.
    const cases = [
      { camera: { x: -2.5, y: -1.5, zoom: 1 }, ratio: 1, scale: 1, left: 2, top: 1 },
      { camera: { x: -0.625, y: -0.375, zoom: 4 }, ratio: 1, scale: 4, left: 2, top: 1 },
      { camera: { x: -0.625, y: -0.375, zoom: 2 }, ratio: 2, scale: 4, left: 2, top: 1 },
      { camera: { x: 2.5, y: 1.5, zoom: 1 }, ratio: 1, scale: 1, left: -3, top: -2 },
    ];

    for (const { camera, ratio, scale, left, top } of cases) {
      const outcome = await page.evaluate(view => window.harness.view(view), {
        ...PLAIN,
        viewport: { width: 480 / ratio, height: 270 / ratio },
        ratio,
        screens: [{ scene: "sprite-blending", rect: { x: 0, y: 0, width: 96, height: 64 } }],
        camera,
        enlargement: { scale, left, top },
      } satisfies IViewCase);

      expectShown(outcome);
      expect(outcome.enlarged?.differing, report(outcome.enlarged ?? outcome)).toBe(0);
    }
  });

  test("shows the same picture, or the same picture one device pixel further, from cameras a fraction of a device pixel apart", async ({ page }) => {
    const digests: Array<number> = [];

    // Thirteen cameras, each 0.08 device pixels right of the one before: the screen moves by one device pixel once.
    for (let step = 0; step <= 12; step++) {
      const x = 10 + step * 0.02;
      const outcome = await page.evaluate(view => window.harness.view(view), {
        ...PLAIN,
        screens: [{ scene: "sprite-blending", rect: { x: 0, y: 0, width: 96, height: 64 } }],
        camera: { x, y: 5, zoom: 4 },
        enlargement: { scale: 4, left: Math.round(-x * 4), top: -20 },
      } satisfies IViewCase);

      expect(outcome.enlarged?.differing, report(outcome.enlarged ?? outcome)).toBe(0);

      digests.push(outcome.digest);
    }

    expect(new Set(digests).size).toBe(2);
    expect(digests.indexOf(digests.at(-1) ?? 0)).toBe(7);
  });

  test("shows the same picture, or the same picture one device pixel further, from cameras a fraction of a device pixel apart at 25%", async ({ page }) => {
    const digests: Array<number> = [];

    // Thirteen cameras, each 0.08 device pixels right of the one before: the screen moves by one device pixel once,
    // and every device pixel shows sixteen whole pixels of it before and after.
    for (let step = 0; step <= 12; step++) {
      const outcome = await page.evaluate(view => window.harness.view(view), {
        ...PLAIN,
        screens: [{ scene: "text-640x448", rect: { x: 0, y: 0, width: 640, height: 448 } }],
        camera: { x: 40 + step * 0.32, y: 20, zoom: 0.25 },
      } satisfies IViewCase);

      expectShown(outcome, true);

      digests.push(outcome.digest);
    }

    expect(new Set(digests).size).toBe(2);
    expect(digests.indexOf(digests.at(-1) ?? 0)).toBe(7);
  });

  test("shows the average of what lies under each device pixel at a zoom above 100% that is not whole, and leaves the screen where the camera puts it", async ({ page }) => {
    for (const [zoom, ratio] of [[1.5, 1], [1, 1.5], [3, 1.5], [2.371, 1]] as const) {
      expectShown(await page.evaluate(view => window.harness.view(view), {
        ...PLAIN,
        viewport: { width: 480 / ratio, height: 270 / ratio },
        ratio,
        screens: [{ scene: "random-3", rect: { x: 0, y: 0, width: 97, height: 61 } }],
        camera: { x: -3.317, y: -2.713, zoom },
      } satisfies IViewCase));
    }
  });

  test("shows lines one pixel wide as wide and as bright wherever the camera puts them, at 150%, 250% and 450%", async ({ page }) => {
    for (const [zoom, ratio] of [[1, 1.5], [2.5, 1], [3, 1.5]] as const) {
      const lights: Array<number> = [];
      const digests = new Set<number>();

      // Twenty-one cameras, each a tenth of a screen pixel further than the one before.
      for (let step = 0; step <= 20; step++) {
        const outcome = await page.evaluate(view => window.harness.view(view), {
          ...PLAIN,
          viewport: { width: 480 / ratio, height: 270 / ratio },
          ratio,
          screens: [{ scene: "thin-lines", rect: { x: 0, y: 0, width: 64, height: 40 } }],
          camera: { x: -4 - step * 0.1 / zoom, y: -3 - step * 0.07 / zoom, zoom },
        } satisfies IViewCase);

        // Half a line under a device pixel lands on a half, which a graphics card rounds either way.
        expectShown(outcome, true);

        lights.push(outcome.light);
        digests.add(outcome.digest);
      }

      // The screen follows the camera, and no line gains or loses a device pixel on the way.
      expect(digests.size, "every camera shows a picture of its own").toBe(21);
      expect((Math.max(...lights) - Math.min(...lights)) / Math.max(...lights), `the light of the picture, camera by camera: ${lights.join(" ")}`).toBeLessThan(0.001);
    }
  });

  test("shows the average of what lies under each device pixel when it is zoomed out", async ({ page }) => {
    for (const zoom of [0.9173, 0.7317, 0.4129, 0.2371]) {
      expectShown(await page.evaluate(view => window.harness.view(view), {
        ...PLAIN,
        screens: [{ scene: "text-640x448", rect: { x: 0, y: 0, width: 640, height: 448 } }],
        camera: { x: -11.317, y: -7.713, zoom },
      } satisfies IViewCase));
    }
  });

  test("shows whole pixels of the screen under each device pixel at 75%, 50% and 25%, to within a level where their average lands on a half", async ({ page }) => {
    for (const zoom of [0.75, 0.5, 0.25]) {
      expectShown(await page.evaluate(view => window.harness.view(view), {
        ...PLAIN,
        screens: [{ scene: "text-640x448", rect: { x: 0, y: 0, width: 640, height: 448 } }],
        camera: { x: -11.3, y: -7.7, zoom },
      } satisfies IViewCase), true);
    }
  });

  test("shows a screen of 1920 by 1080 small without skipping any of it, down to 5%", async ({ page }) => {
    for (const zoom of [0.2371, 0.0537]) {
      expectShown(await page.evaluate(view => window.harness.view(view), {
        ...PLAIN,
        screens: [{ scene: "text-1920x1080", rect: { x: 0, y: 0, width: 1920, height: 1080 } }],
        camera: { x: -3.517, y: -2.513, zoom },
      } satisfies IViewCase));
    }

    expectShown(await page.evaluate(view => window.harness.view(view), {
      ...PLAIN,
      screens: [{ scene: "text-1920x1080", rect: { x: 0, y: 0, width: 1920, height: 1080 } }],
      camera: { x: -3.5, y: -2.5, zoom: 0.05 },
    } satisfies IViewCase), true);
  });

  test("shows a screen of 1920 by 1080 as a thumbnail twenty device pixels wide, each of which averages ten thousand of its pixels", async ({ page }) => {
    const outcome = await page.evaluate(view => window.harness.view(view), {
      ...PLAIN,
      screens: [{ scene: "text-1920x1080", rect: { x: 30.37, y: 20.61, width: 20.13, height: 11.17 } }],
      camera: { x: 0, y: 0, zoom: 1 },
    } satisfies IViewCase);

    expectShown(outcome);
    expect(outcome.drawn).toBeLessThanOrEqual(22 * 13);
  });

  test("shows the background through a screen that hides only a part of it, and a checkerboard when there is one", async ({ page }) => {
    for (const checkerboard of [null, { light: 0xFFFFFFFF, dark: 0xCCCCCCFF, size: 8 }]) {
      for (const zoom of [3, 1.713, 0.6131]) {
        expectShown(await page.evaluate(view => window.harness.view(view), {
          ...PLAIN,
          background: 0x3A506BFF,
          checkerboard,
          screens: [{ scene: "magnified", rect: { x: 0, y: 0, width: 64, height: 64 } }],
          camera: { x: -5.217, y: -4.413, zoom },
        } satisfies IViewCase));
      }
    }
  });

  test("outlines every pixel with a grid one device pixel wide once the pixels are large enough, and not before", async ({ page }) => {
    const view = {
      ...PLAIN,
      grid: { color: 0xFFFFFF40, from: 8 },
      screens: [{ scene: "random-5", rect: { x: 0, y: 0, width: 64, height: 64 } }],
    } satisfies Partial<IViewCase>;
    const fine = await page.evaluate(spec => window.harness.view(spec), { ...view, camera: { x: -1.3, y: -0.6, zoom: 16 } } satisfies IViewCase);
    const coarse = await page.evaluate(spec => window.harness.view(spec), { ...view, camera: { x: -8, y: -4, zoom: 4 }, enlargement: { scale: 4, left: 32, top: 16 } } satisfies IViewCase);
    const uneven = await page.evaluate(spec => window.harness.view(spec), { ...view, camera: { x: -1.317, y: -0.613, zoom: 9.413 } } satisfies IViewCase);

    expectShown(fine);
    expectShown(uneven);
    expectShown(coarse);
    expect(coarse.enlarged?.most, report(coarse.enlarged ?? coarse)).toBeLessThanOrEqual(1);
  });

  test("shows several screens side by side, each stretched over its own rectangle of the world", async ({ page }) => {
    const outcome = await page.evaluate(view => window.harness.view(view), {
      ...PLAIN,
      checkerboard: { light: 0x606060FF, dark: 0x505050FF, size: 6 },
      // The same canvas of 640 by 448 units at two resolutions, and a third screen that overlaps both.
      screens: [
        { scene: "text-640x448", rect: { x: 0, y: 0, width: 640, height: 448 } },
        { scene: "text-1920x1080", rect: { x: 660, y: 0, width: 640, height: 448 } },
        { scene: "magnified", rect: { x: 560, y: 200, width: 200, height: 200 } },
      ],
      camera: { x: -15.17, y: -40.13, zoom: 0.3517 },
    } satisfies IViewCase);

    expectShown(outcome);
  });

  test("stretches a screen along one axis and squeezes it along the other when its rectangle says so", async ({ page }) => {
    expectShown(await page.evaluate(view => window.harness.view(view), {
      ...PLAIN,
      screens: [{ scene: "random-3", rect: { x: 10.17, y: 10.13, width: 300, height: 20 } }],
      camera: { x: 0, y: 0, zoom: 1.2531 },
    } satisfies IViewCase));
  });

  test("shows a rectangle that is told from its opposite corner the same way up", async ({ page }) => {
    const camera = { x: -20, y: -10, zoom: 2 };
    const upright = await page.evaluate(view => window.harness.view(view), { ...PLAIN, camera, screens: [{ scene: "random-3", rect: { x: 0, y: 0, width: 97, height: 61 } }] } satisfies IViewCase);
    const turned = await page.evaluate(view => window.harness.view(view), { ...PLAIN, camera, screens: [{ scene: "random-3", rect: { x: 97, y: 61, width: -97, height: -61 } }] } satisfies IViewCase);

    expectShown(upright);
    expect(turned.digest).toBe(upright.digest);
  });

  test("draws only the background when no screen is in view", async ({ page }) => {
    const outcome = await page.evaluate(view => window.harness.view(view), {
      ...PLAIN,
      screens: [{ scene: "random-3", rect: { x: 5000, y: 5000, width: 97, height: 61 } }],
      camera: { x: 0, y: 0, zoom: 1 },
    } satisfies IViewCase);

    expect(outcome.drawn).toBe(0);
    expect(outcome.differing).toBe(0);
  });

  test("cuts a screen off at the edges of the canvas, at the far corner of a screen that is much larger than the canvas", async ({ page }) => {
    const outcome = await page.evaluate(view => window.harness.view(view), {
      ...PLAIN,
      screens: [{ scene: "text-1920x1080", rect: { x: 0, y: 0, width: 1920, height: 1080 } }],
      // At 6400% the screen is 122880 device pixels wide, and the canvas looks at its bottom right corner.
      camera: { x: 1915.3, y: 1077.1, zoom: 64 },
      enlargement: { scale: 64, left: -122_579, top: -68_934 },
    } satisfies IViewCase);

    expectShown(outcome);
    expect(outcome.enlarged?.differing, report(outcome.enlarged ?? outcome)).toBe(0);
  });
});
