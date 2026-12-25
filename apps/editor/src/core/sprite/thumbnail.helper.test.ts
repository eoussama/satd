import { describe, expect, it } from "vitest";

import { getRecording } from "../../test/context.ts";
import { paintThumbnail } from "./thumbnail.helper.ts";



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
