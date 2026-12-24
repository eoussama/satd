import type { ITextDraw } from "../../src/types/textdraw.type.ts";

import { describe, expect, it } from "vitest";

import { DEFAULT_TEXTDRAW } from "../../src/consts/textdraw.const.ts";
import { EAlignment } from "../../src/enums/alignment.enum.ts";
import { EFont } from "../../src/enums/font.enum.ts";
import { EScope } from "../../src/enums/scope.enum.ts";
import { createTextDraw } from "../../src/helpers/textdraw.helper.ts";



/**
 * @description
 * A TextDraw that differs from the defaults in every field
 */
const CUSTOM: ITextDraw = {
  id: "b",
  name: "gSpeedometer",
  scope: EScope.PLAYER,
  text: "~r~100 km/h",
  position: { x: -12.5, y: 700 },
  letterSize: { x: 0.25, y: -1 },
  textSize: { x: 320, y: 0 },
  alignment: EAlignment.CENTER,
  color: 0xFFFFFFFF,
  useBox: true,
  boxColor: 0x00000066,
  shadow: 0,
  outline: 1,
  backgroundColor: 0x11223344,
  font: EFont.PRICEDOWN,
  proportional: false,
  selectable: true,
  preview: {
    model: 411,
    rotation: { x: -16, y: 0, z: -55 },
    zoom: 0.5,
    vehicleColors: [3, 6],
  },
};

describe("createTextDraw", () => {
  it("should fill everything but the id and the name from the defaults", () => {
    expect(createTextDraw({ id: "a", name: "gTitle" })).toEqual({ id: "a", name: "gTitle", ...DEFAULT_TEXTDRAW });
  });

  it("should keep every field it is given", () => {
    expect(createTextDraw(CUSTOM)).toEqual(CUSTOM);
  });

  it("should keep values the game allows, however odd", () => {
    const textdraw = createTextDraw({ id: "a", name: "gOdd", text: "", shadow: 0, useBox: false, position: { x: -1000, y: 99999 } });

    expect(textdraw.text).toBe("");
    expect(textdraw.shadow).toBe(0);
    expect(textdraw.useBox).toBe(false);
    expect(textdraw.position).toEqual({ x: -1000, y: 99999 });
  });

  it("should fill the parts of a model preview it is not given", () => {
    const textdraw = createTextDraw({ id: "a", name: "gCar", font: EFont.PREVIEW, preview: { model: 411 } });

    expect(textdraw.preview).toEqual({ ...DEFAULT_TEXTDRAW.preview, model: 411 });
  });

  it("should take a field given as undefined for one it is not given", () => {
    const textdraw = createTextDraw({ id: "a", name: "gTitle", text: undefined, preview: undefined });

    expect(textdraw).toEqual({ id: "a", name: "gTitle", ...DEFAULT_TEXTDRAW });
  });

  it("should share nothing with the defaults", () => {
    const textdraw = createTextDraw({ id: "a", name: "gTitle" });

    expect(textdraw.position).not.toBe(DEFAULT_TEXTDRAW.position);
    expect(textdraw.letterSize).not.toBe(DEFAULT_TEXTDRAW.letterSize);
    expect(textdraw.textSize).not.toBe(DEFAULT_TEXTDRAW.textSize);
    expect(textdraw.preview).not.toBe(DEFAULT_TEXTDRAW.preview);
    expect(textdraw.preview.rotation).not.toBe(DEFAULT_TEXTDRAW.preview.rotation);
    expect(textdraw.preview.vehicleColors).not.toBe(DEFAULT_TEXTDRAW.preview.vehicleColors);
  });

  it("should share nothing with what it is created from", () => {
    const textdraw = createTextDraw(CUSTOM);

    expect(textdraw.position).not.toBe(CUSTOM.position);
    expect(textdraw.letterSize).not.toBe(CUSTOM.letterSize);
    expect(textdraw.textSize).not.toBe(CUSTOM.textSize);
    expect(textdraw.preview).not.toBe(CUSTOM.preview);
    expect(textdraw.preview.rotation).not.toBe(CUSTOM.preview.rotation);
    expect(textdraw.preview.vehicleColors).not.toBe(CUSTOM.preview.vehicleColors);
  });

  it("should list its fields in the order the record declares them", () => {
    expect(Object.keys(createTextDraw({ id: "a", name: "gTitle" }))).toEqual(Object.keys(CUSTOM));
  });
});
