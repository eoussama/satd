import { describe, expect, it } from "vitest";

import { givesBack } from "./pixels.ts";



/**
 * @description
 * Make a canvas that gives back the same pixel wherever it is looked at
 *
 * @param pixel - Its red, green, blue and alpha
 * @returns What there is of it
 */
function canvasOf(...pixel: ReadonlyArray<number>): Pick<CanvasImageData, "getImageData"> {
  return { getImageData: (_x: number, _y: number, width: number) => ({ data: Uint8ClampedArray.from({ length: width * 4 }, (_, index) => pixel[index % 4]!) }) as ImageData };
}

describe("whether a browser gives back what is drawn", () => {
  it("should be so for the black that was drawn, also where it is changed by a hair", () => {
    expect([givesBack(canvasOf(0, 0, 0, 255)), givesBack(canvasOf(1, 0, 1, 254))]).toEqual([true, true]);
  });

  it("should not be so for anything else in its place", () => {
    expect([givesBack(canvasOf(12, 0, 0, 255)), givesBack(canvasOf(255, 255, 255, 255)), givesBack(canvasOf(0, 0, 0, 0))]).toEqual([false, false, false]);
  });
});
