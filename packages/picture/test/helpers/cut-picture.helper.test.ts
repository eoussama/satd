import { describe, expect, it } from "vitest";
import { cutPicture } from "../../src/index.ts";



const PICTURE = { width: 3, height: 2, pixels: Uint8Array.from({ length: 24 }, (_, index) => index) };

describe("cutPicture", () => {
  it("should give what is in the rectangle, row by row", () => {
    expect(cutPicture(PICTURE, { x: 1, y: 0, width: 2, height: 2 })).toEqual({ width: 2, height: 2, pixels: Uint8Array.from([4, 5, 6, 7, 8, 9, 10, 11, 16, 17, 18, 19, 20, 21, 22, 23]) });
    expect(cutPicture(PICTURE, { x: 2, y: 1, width: 1, height: 1 }).pixels).toEqual(Uint8Array.from([20, 21, 22, 23]));
  });

  it("should give the very picture when that is all of it", () => {
    expect(cutPicture(PICTURE, { x: 0, y: 0, width: 3, height: 2 })).toBe(PICTURE);
  });
});
