import type { IScreen } from "../../src/types/screen.type.ts";

import { describe, expect, it } from "vitest";

import { getPixelsPerUnit, isOnScreen, toGlyphScale, toTextPosition, toTextWidth } from "../../src/helpers/screen.helper.ts";



/**
 * @description
 * The screen most of the worked examples of the reference are on
 */
const FULL_HD: IScreen = { width: 1920, height: 1080 };

/**
 * @description
 * Make a screen of a given height, as wide as a 4:3 screen of that height
 *
 * @param height - The height of the screen, in pixels
 * @returns The screen
 */
function screenOf(height: number): IScreen {
  return { width: Math.round(height * 4 / 3), height };
}

describe("getPixelsPerUnit", () => {
  it("should give a unit one pixel each way on a screen the size of the canvas", () => {
    expect(getPixelsPerUnit({ width: 640, height: 448 })).toEqual({ x: 1, y: 1 });
  });

  it("should stretch a unit by each axis of the screen on its own", () => {
    expect(getPixelsPerUnit({ width: 640, height: 480 })).toEqual({ x: 1, y: 1.071428656578064 });
    expect(getPixelsPerUnit({ width: 1024, height: 768 })).toEqual({ x: 1.600000023841858, y: 1.7142858505249023 });
    expect(getPixelsPerUnit({ width: 1680, height: 1050 })).toEqual({ x: 2.625, y: 2.34375 });
    expect(getPixelsPerUnit(FULL_HD)).toEqual({ x: 3, y: 2.4107143878936768 });
    expect(getPixelsPerUnit({ width: 2560, height: 1080 })).toEqual({ x: 4, y: 2.4107143878936768 });
  });

  it("should match the stretch table of the reference", () => {
    const { x, y } = getPixelsPerUnit(FULL_HD);

    expect(y).toBeCloseTo(2.4107, 4);
    expect(x / y).toBeCloseTo(1.2444, 4);
  });
});

describe("toTextPosition", () => {
  it("should place the positions of the reference's example at 1920 by 1080", () => {
    expect(toTextPosition({ x: 0, y: 0 }, FULL_HD)).toEqual({ x: 0, y: 0 });
    expect(toTextPosition({ x: 320, y: 224 }, FULL_HD)).toEqual({ x: 960, y: 540 });
    expect(toTextPosition({ x: 640, y: 448 }, FULL_HD)).toEqual({ x: 1920, y: 1080 });

    const below = toTextPosition({ x: 320, y: 240 }, FULL_HD);
    const fractional = toTextPosition({ x: 497.5, y: 101.25 }, FULL_HD);

    expect(below.x).toBe(960);
    expect(below.y).toBeCloseTo(578.57, 2);
    expect(fractional.x).toBe(1492.5);
    expect(fractional.y).toBeCloseTo(244.08, 2);
  });

  it("should round every step to 32 bits, as the game does", () => {
    expect(toTextPosition({ x: 320, y: 200 }, FULL_HD)).toEqual({ x: 960, y: 482.142822265625 });
    expect(toTextPosition({ x: 100, y: 100 }, FULL_HD)).toEqual({ x: 300, y: 241.0714111328125 });
    expect(toTextPosition({ x: 200, y: 150 }, { width: 640, height: 480 })).toEqual({ x: 200, y: 160.714263916015625 });
    expect(toTextPosition({ x: 0.1, y: 0.1 }, { width: 1366, height: 768 })).toEqual({ x: 0.21337890625, y: 0.17138671875 });
  });

  it("should neither clamp nor round a position that lies off the canvas", () => {
    expect(toTextPosition({ x: -10.5, y: -3.25 }, FULL_HD)).toEqual({ x: -31.5, y: -7.8348388671875 });
    expect(toTextPosition({ x: 700, y: 500 }, FULL_HD)).toEqual({ x: 2100, y: 1205.357177734375 });
  });

  it("should put x at 0 on pixel 0 exactly, at every common screen width", () => {
    for (const width of [640, 800, 1024, 1280, 1366, 1440, 1600, 1680, 1920, 2560, 3440, 3840]) {
      expect(toTextPosition({ x: 0, y: 0 }, { width, height: 448 }).x).toBe(0);
    }
  });

  it("should put y at 0 on pixel 0 exactly at the screen heights the reference lists for it", () => {
    for (const height of [448, 600, 720, 864, 1024, 1050, 1080, 1200, 1440, 2160]) {
      expect(toTextPosition({ x: 0, y: 0 }, screenOf(height)).y).toBe(0);
    }
  });

  it("should put y at 0 a hair above the screen at the other heights the reference lists", () => {
    expect(toTextPosition({ x: 0, y: 0 }, screenOf(480)).y).toBe(-0.000030517578125);
    expect(toTextPosition({ x: 0, y: 0 }, screenOf(768)).y).toBe(-0.00006103515625);
    expect(toTextPosition({ x: 0, y: 0 }, screenOf(800)).y).toBe(-0.00006103515625);
    expect(toTextPosition({ x: 0, y: 0 }, screenOf(900)).y).toBe(-0.0001220703125);
    expect(toTextPosition({ x: 0, y: 0 }, screenOf(960)).y).toBe(-0.00006103515625);
    expect(toTextPosition({ x: 0, y: 0 }, screenOf(1600)).y).toBe(-0.0001220703125);
  });
});

describe("toGlyphScale", () => {
  it("should give the scale of the reference's glyph example", () => {
    const scale = toGlyphScale({ x: 0.48, y: 1.12 }, FULL_HD);

    expect(scale.x).toBeCloseTo(1.44, 6);
    expect(scale.y).toBeCloseTo(1.35, 6);
    expect(scale).toEqual({ x: 1.4399999380111694, y: 1.350000023841858 });
  });

  it("should halve the scale down, and scale each axis by its own", () => {
    expect(toGlyphScale({ x: 0.3, y: 1.5 }, { width: 640, height: 480 })).toEqual({ x: 0.30000001192092896, y: 0.8035714626312256 });
    expect(toGlyphScale({ x: 0.3, y: 1.5 }, FULL_HD)).toEqual({ x: 0.9000000357627869, y: 1.8080358505249023 });
  });

  it("should take a letter size of zero or less as it is", () => {
    expect(toGlyphScale({ x: -0.5, y: 0 }, { width: 1366, height: 768 })).toEqual({ x: -1.0671875476837158, y: 0 });
  });
});

describe("toTextWidth", () => {
  it("should give the wrap limits of the reference's examples", () => {
    expect(toTextWidth(160, FULL_HD)).toBe(480);
    expect(toTextWidth(200, FULL_HD)).toBe(600);
    expect(toTextWidth(60, FULL_HD)).toBe(180);
    expect(toTextWidth(440, { width: 640, height: 480 })).toBe(440);
    expect(toTextWidth(440, FULL_HD)).toBe(1320);
  });

  it("should scale by the width of the screen only", () => {
    expect(toTextWidth(1280, { width: 1920, height: 1 })).toBe(3840);
    expect(toTextWidth(123.4, { width: 1366, height: 768 })).toBe(263.38189697265625);
  });

  it("should take a size of zero or less as it is", () => {
    expect(toTextWidth(0, { width: 800, height: 600 })).toBe(0);
    expect(toTextWidth(-50, { width: 1280, height: 720 })).toBe(-100);
  });
});

describe("isOnScreen", () => {
  const screen = { width: 640, height: 448 };

  it("should hold for a pen on the screen, on every edge of it too", () => {
    for (const [x, y] of [[0, 0], [640, 448], [640, 0], [0, 448], [320.5, 0.001]] as const) {
      expect(isOnScreen(x, y, screen)).toBe(true);
    }
  });

  it("should not hold for a pen past an edge, by however little", () => {
    for (const [x, y] of [[-0.001, 10], [10, -0.001], [640.001, 10], [10, 448.001]] as const) {
      expect(isOnScreen(x, y, screen)).toBe(false);
    }
  });
});
