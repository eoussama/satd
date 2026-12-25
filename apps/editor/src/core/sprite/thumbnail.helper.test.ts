import { describe, expect, it } from "vitest";

import { getRecording } from "../../test/context.ts";
import { getThumbnailScale, paintThumbnail } from "./thumbnail.helper.ts";



describe("the small picture of a texture on a canvas", () => {
  it("should give the canvas the size of the picture, and put its pixels on it", () => {
    const canvas = document.createElement("canvas");
    const pixels = Uint8ClampedArray.from([255, 0, 0, 255, 0, 255, 0, 255]);

    paintThumbnail(canvas, { width: 2, height: 1, pixels });

    const [put] = getRecording(canvas).calls.filter(call => call.method === "putImageData");
    const image = put?.args[0] as ImageData;

    expect([canvas.width, canvas.height]).toEqual([2, 1]);
    expect([image.width, image.height, Array.from(image.data)]).toEqual([2, 1, Array.from(pixels)]);
    expect(put?.args.slice(1)).toEqual([0, 0]);
  });
});

describe("how many times larger a texture is shown", () => {
  it("should be as many whole times as a tile has room for", () => {
    expect(getThumbnailScale({ width: 16, height: 16 })).toBe(4);
    expect(getThumbnailScale({ width: 8, height: 8 })).toBe(8);
    expect(getThumbnailScale({ width: 24, height: 12 })).toBe(2);
    expect(getThumbnailScale({ width: 8, height: 32 })).toBe(2);
  });

  it("should be its own size for a texture with no room to grow", () => {
    expect(getThumbnailScale({ width: 64, height: 32 })).toBe(1);
    expect(getThumbnailScale({ width: 48, height: 48 })).toBe(1);
    expect(getThumbnailScale({ width: 512, height: 512 })).toBe(1);
  });
});
