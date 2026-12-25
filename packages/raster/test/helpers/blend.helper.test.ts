import { describe, expect, it } from "vitest";

import { blendChannel, roundChannel, tintChannel } from "../../src/helpers/blend.helper.ts";



describe("tintChannel", () => {
  it("should leave a texel as it is under a full tint, and a tint as it is on a full texel", () => {
    for (const value of [0, 1, 127, 128, 221, 254, 255]) {
      expect(tintChannel(value, 255)).toBe(value);
      expect(tintChannel(255, value)).toBe(value);
    }
  });

  it("should give nothing when either has nothing", () => {
    expect(tintChannel(0, 200)).toBe(0);
    expect(tintChannel(200, 0)).toBe(0);
  });

  it("should multiply the two as fractions of 255", () => {
    expect(tintChannel(255, 0xE1)).toBe(225);
    expect(tintChannel(51, 85)).toBe(17);
    expect(tintChannel(128, 128)).toBeCloseTo(64.2509803, 6);
  });

  it("should not round what it gives", () => {
    expect(tintChannel(127.5, 255)).toBe(127.5);
    expect(tintChannel(1, 1)).toBe(1 / 255);
  });
});

describe("roundChannel", () => {
  it("should leave a whole number as it is", () => {
    expect(roundChannel(0)).toBe(0);
    expect(roundChannel(128)).toBe(128);
    expect(roundChannel(255)).toBe(255);
  });

  it("should go to the nearest whole number", () => {
    expect(roundChannel(0.49)).toBe(0);
    expect(roundChannel(0.51)).toBe(1);
    expect(roundChannel(127.4999)).toBe(127);
    expect(roundChannel(254.6)).toBe(255);
  });

  it("should go up halfway between two whole numbers", () => {
    expect(roundChannel(0.5)).toBe(1);
    expect(roundChannel(127.5)).toBe(128);
    expect(roundChannel(254.5)).toBe(255);
  });
});

describe("blendChannel", () => {
  it("should give the source at a full alpha, whatever lies behind", () => {
    for (const destination of [0, 77, 255]) {
      expect(blendChannel(0, destination, 255)).toBe(0);
      expect(blendChannel(200, destination, 255)).toBe(200);
      expect(blendChannel(255, destination, 255)).toBe(255);
    }
  });

  it("should leave what lies behind at no alpha, whatever the source", () => {
    for (const source of [0, 77, 255]) {
      expect(blendChannel(source, 0, 0)).toBe(0);
      expect(blendChannel(source, 200, 0)).toBe(200);
      expect(blendChannel(source, 255, 0)).toBe(255);
    }
  });

  it("should take the alpha of the source and the rest of what lies behind", () => {
    // (200 * 128 + 100 * 127) / 255 = 150.196
    expect(blendChannel(200, 100, 128)).toBe(150);

    // (255 * 128) / 255 = 128, and (255 * 127) / 255 = 127
    expect(blendChannel(255, 0, 128)).toBe(128);
    expect(blendChannel(0, 255, 128)).toBe(127);
  });

  it("should keep a color that is blended over itself", () => {
    for (const value of [0, 1, 100, 254, 255]) {
      for (const alpha of [1, 64, 128, 221, 254]) {
        expect(blendChannel(value, value, alpha)).toBe(value);
      }
    }
  });

  it("should round to the nearest whole number just under and just over a half", () => {
    // 127 / 255 = 0.498, and 128 / 255 = 0.502
    expect(blendChannel(127, 0, 1)).toBe(0);
    expect(blendChannel(128, 0, 1)).toBe(1);

    // (255 * 1 + 254 * 254) / 255 = 254.004, and (0 * 1 + 1 * 254) / 255 = 0.996
    expect(blendChannel(255, 254, 1)).toBe(254);
    expect(blendChannel(0, 1, 1)).toBe(1);

    // (100 * 254 + 228 * 1) / 255 = 100.502, and (100 * 254 + 227 * 1) / 255 = 100.498
    expect(blendChannel(100, 228, 254)).toBe(101);
    expect(blendChannel(100, 227, 254)).toBe(100);
  });

  it("should go up when the blend lands exactly halfway, which only an alpha between two whole numbers does", () => {
    // 255 * 127.5 / 255 = 127.5
    expect(blendChannel(255, 0, 127.5)).toBe(128);
    expect(blendChannel(0, 255, 127.5)).toBe(128);

    // 3 * 42.5 / 255 = 0.5
    expect(blendChannel(3, 0, 42.5)).toBe(1);
  });

  it("should take a source and an alpha that are not whole numbers, as a filtered texel gives them", () => {
    // (63.75 * 63.75 + 10 * 191.25) / 255 = 23.4375
    expect(blendChannel(63.75, 10, 63.75)).toBe(23);
  });
});
