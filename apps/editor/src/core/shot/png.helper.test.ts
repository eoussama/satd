import { describe, expect, it } from "vitest";

import { inflate, readPng } from "../../test/png.ts";
import { encodePng } from "./png.helper.ts";



/**
 * @description
 * Make the pixels of a picture no two of which are alike, the see-through ones included
 *
 * @param width - How many pixels wide it is
 * @param height - How many pixels tall it is
 * @returns The pixels
 */
function makePixels(width: number, height: number): Uint8Array {
  return Uint8Array.from({ length: width * height * 4 }, (_, index) => (index * 73 + Math.floor(index / 7) * 31) % 256);
}

describe("a PNG file", () => {
  it("should hold every pixel as it is, down to the color of one that is next to see-through", async () => {
    const pixels = makePixels(13, 7);

    pixels.set([200, 100, 50, 1], 0);

    const picture = await readPng(await encodePng(13, 7, pixels), inflate);

    expect(picture.width).toBe(13);
    expect(picture.height).toBe(7);
    expect(picture.pixels).toEqual(pixels);
    expect(picture.chunks).toEqual(["IHDR", "IDAT", "IEND"]);
  });

  it("should hold a picture of more rows than are compressed at a time", async () => {
    const pixels = makePixels(3, 300);

    expect((await readPng(await encodePng(3, 300, pixels), inflate)).pixels).toEqual(pixels);
  });

  it("should end each chunk with the check the format asks for", async () => {
    const file = await encodePng(1, 1, Uint8Array.of(0, 0, 0, 0));

    // The end of every PNG file there is: a chunk that holds nothing, and its check.
    expect([...file.slice(-12)]).toEqual([0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130]);
  });

  it("should be small for a picture of one color", async () => {
    expect((await encodePng(640, 448, new Uint8Array(640 * 448 * 4).fill(40))).length).toBeLessThan(3000);
  });
});
