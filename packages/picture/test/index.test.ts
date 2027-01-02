import { describe, expect, it } from "vitest";

import * as picture from "../src/index.ts";



describe("the package", () => {
  it("should export what writes a picture and what reads one", () => {
    expect(Object.keys(picture).toSorted()).toEqual(["PictureError", "cutPicture", "decodePng", "encodePng", "isPng", "readOrientation", "readPicture", "turnPicture"]);
  });
});
