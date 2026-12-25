import { describe, expect, it } from "vitest";

import { createTarget, toPicture } from "../../src/helpers/target.helper.ts";
import { readPixel } from "../builders/target.builder.ts";



describe("createTarget", () => {
  it("should hold 256 by 256 pixels of 4 bytes, and a depth for each", () => {
    const target = createTarget(0);

    expect(target.pixels).toHaveLength(256 * 256 * 4);
    expect(target.depth).toHaveLength(256 * 256);
  });

  it("should clear every pixel to the background color, alpha included", () => {
    const target = createTarget(0x11223344);

    expect(readPixel(target, 0, 0)).toEqual([0x11, 0x22, 0x33, 0x44]);
    expect(readPixel(target, 255, 255)).toEqual([0x11, 0x22, 0x33, 0x44]);
    expect(readPixel(target, 100, 7)).toEqual([0x11, 0x22, 0x33, 0x44]);
  });

  it("should keep the color of a background that hides nothing", () => {
    expect(readPixel(createTarget(0xFF800000), 5, 5)).toEqual([255, 128, 0, 0]);
  });

  it("should clear the depth to its far end", () => {
    expect(createTarget(0).depth.every(depth => depth === 0xFFFFFF)).toBe(true);
  });
});

describe("toPicture", () => {
  it("should give what was rendered as a picture of 256 by 256", () => {
    const target = createTarget(0x000000FF);
    const picture = toPicture(target);

    expect(picture.width).toBe(256);
    expect(picture.height).toBe(256);
    expect(picture.pixels).toBe(target.pixels);
  });
});
