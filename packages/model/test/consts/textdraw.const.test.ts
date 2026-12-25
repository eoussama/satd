import { describe, expect, it } from "vitest";

import { DEFAULT_TEXTDRAW } from "../../src/consts/textdraw.const.ts";
import { EAlignment } from "../../src/enums/alignment.enum.ts";
import { EFont } from "../../src/enums/font.enum.ts";
import { EScope } from "../../src/enums/scope.enum.ts";



describe("the default TextDraw", () => {
  it("should hold what the server gives a TextDraw before a script sets anything", () => {
    expect(DEFAULT_TEXTDRAW).toMatchObject({
      letterSize: { x: Math.fround(0.48), y: Math.fround(1.12) },
      textSize: { x: 1280, y: 1280 },
      alignment: EAlignment.LEFT,
      color: 0xE1E1E1FF,
      useBox: false,
      boxColor: 0x80808080,
      shadow: 2,
      outline: 0,
      backgroundColor: 0x000000FF,
      font: EFont.SUBTITLES,
      proportional: true,
      selectable: false,
      preview: {
        model: 0,
        rotation: { x: 0, y: 0, z: 0 },
        zoom: 1,
        vehicleColors: [-1, -1],
      },
    });
  });

  it("should hold every float as the float32 the game holds, not as the double that was typed", () => {
    const { letterSize, position, preview, textSize } = DEFAULT_TEXTDRAW;
    const floats = [position.x, position.y, letterSize.x, letterSize.y, textSize.x, textSize.y, preview.rotation.x, preview.rotation.y, preview.rotation.z, preview.zoom];

    expect(floats.filter(value => Math.fround(value) !== value)).toEqual([]);
    expect(letterSize.x).not.toBe(0.48);
    expect(letterSize.x).toBe(0.47999998927116394);
    expect(letterSize.y).toBe(1.1200000047683716);
  });

  it("should start as a global TextDraw that draws a blank at the canvas's origin", () => {
    expect(DEFAULT_TEXTDRAW.scope).toBe(EScope.GLOBAL);
    expect(DEFAULT_TEXTDRAW.text).toBe("_");
    expect(DEFAULT_TEXTDRAW.position).toEqual({ x: 0, y: 0 });
  });

  it("should leave out what tells one TextDraw from another", () => {
    expect(DEFAULT_TEXTDRAW).not.toHaveProperty("id");
    expect(DEFAULT_TEXTDRAW).not.toHaveProperty("name");
  });
});
