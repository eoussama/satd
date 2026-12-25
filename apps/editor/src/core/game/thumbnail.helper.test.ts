import type { IPicture } from "@satd/raster";

import { describe, expect, it } from "vitest";

import { toThumbnail } from "./thumbnail.helper.ts";



/**
 * @description
 * Make a picture from a color for each of its pixels
 *
 * @param width - How many pixels wide it is
 * @param height - How many pixels tall it is
 * @param paint - Gives the red, green, blue and alpha of a pixel
 * @returns The picture
 */
function picture(width: number, height: number, paint: (x: number, y: number) => ReadonlyArray<number>): IPicture {
  return { width, height, pixels: Uint8Array.from({ length: width * height * 4 }, (_, index) => paint(Math.floor(index / 4) % width, Math.floor(index / 4 / width))[index % 4] ?? 0) };
}

describe("the small version of a picture", () => {
  it("should be no larger along its longest side than the size, with the shape of the picture", () => {
    const wide = toThumbnail(picture(64, 32, () => [255, 0, 0, 255]), 16);
    const tall = toThumbnail(picture(32, 128, () => [255, 0, 0, 255]), 16);

    expect([wide.width, wide.height]).toEqual([16, 8]);
    expect([tall.width, tall.height]).toEqual([4, 16]);
    expect(wide.pixels).toHaveLength(16 * 8 * 4);
  });

  it("should be the picture as it is when the picture is already that small, and never larger", () => {
    const small = picture(4, 2, (x, y) => [x * 60, y * 100, 7, 255]);
    const thumbnail = toThumbnail(small, 64);

    expect([thumbnail.width, thumbnail.height]).toEqual([4, 2]);
    expect(Array.from(thumbnail.pixels)).toEqual(Array.from(small.pixels));
  });

  it("should give each of its pixels the average of the pixels it stands for", () => {
    const thumbnail = toThumbnail(picture(4, 4, x => x < 2 ? [200, 100, 0, 255] : [0, 100, 200, 255]), 2);

    expect(Array.from(thumbnail.pixels.slice(0, 8))).toEqual([200, 100, 0, 255, 0, 100, 200, 255]);

    const mixed = toThumbnail(picture(2, 2, x => x === 0 ? [200, 0, 0, 255] : [0, 0, 100, 255]), 1);

    expect(Array.from(mixed.pixels)).toEqual([100, 0, 50, 255]);
  });

  it("should weigh each pixel by its alpha, so that what is see-through does not darken an edge", () => {
    const edge = toThumbnail(picture(2, 2, x => x === 0 ? [255, 255, 255, 255] : [0, 0, 0, 0]), 1);

    expect(Array.from(edge.pixels)).toEqual([255, 255, 255, 128]);
  });

  it("should leave black and see-through what stands for nothing but see-through pixels", () => {
    expect(Array.from(toThumbnail(picture(2, 2, () => [90, 90, 90, 0]), 1).pixels)).toEqual([0, 0, 0, 0]);
  });

  it("should never be without a pixel, however thin the picture", () => {
    const thin = toThumbnail(picture(256, 2, () => [1, 2, 3, 255]), 16);

    expect([thin.width, thin.height]).toEqual([16, 1]);
  });
});
