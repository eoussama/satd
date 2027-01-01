import type { ITextDraw } from "@satd/model";

import { createTextDraw, DEFAULT_TEXTDRAW, EAlignment, EFont, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ESheetProperty } from "../../src/enums/property.enum.ts";
import { getSheetFields, toSheetField, toSheetTextDraw } from "../../src/helpers/field.helper.ts";



/**
 * @description
 * A TextDraw that differs from the defaults in every field
 */
const CUSTOM: ITextDraw = createTextDraw({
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
  preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, zoom: 0.5, vehicleColors: [3, 6] },
});

/**
 * @description
 * No offset: what a rule outside every group has
 */
const NONE = { x: 0, y: 0 };

describe("getSheetFields", () => {
  it("should lay a TextDraw out by property, each with as many values as it takes", () => {
    expect(getSheetFields(CUSTOM)).toEqual({
      "id": ["b"],
      "scope": [EScope.PLAYER],
      "text": ["~r~100 km/h"],
      "position": [-12.5, 700],
      "letter-size": [0.25, -1],
      "text-size": [320, 0],
      "alignment": [EAlignment.CENTER],
      "color": [0xFFFFFFFF],
      "use-box": [true],
      "box-color": [0x00000066],
      "shadow": [0],
      "outline": [1],
      "background-color": [0x11223344],
      "font": [EFont.PRICEDOWN],
      "proportional": [false],
      "selectable": [true],
      "preview-model": [411],
      "preview-rotation": [-16, 0, -55],
      "preview-zoom": [0.5],
      "preview-vehicle-colors": [3, 6],
      "origin": [],
      "part": [false],
      "own": [""],
      "prefab": [],
      "prefab-version": [],
      "prefab-place": [],
      "prefab-scale": [],
      "prefab-without": [],
      "prefab-arranged": [],
      "prefab-settings": [],
      "piece": [],
      "piece-place": [],
      "piece-screen": [],
      "piece-settings": [],
      "piece-without": [],
      "piece-arranged": [],
    });
    expect(getSheetFields({ ...CUSTOM, part: "label", own: ["model", "text"] })).toMatchObject({ part: ["label"], own: ["text, preview-model"] });
  });

  it("should have a list for every property, in the order a sheet is printed in", () => {
    expect(Object.keys(getSheetFields(CUSTOM))).toEqual(Object.values(ESheetProperty));
  });

  it("should not hand out the vehicle colors of the TextDraw itself", () => {
    expect(getSheetFields(CUSTOM)["preview-vehicle-colors"]).not.toBe(CUSTOM.preview.vehicleColors);
  });
});

describe("toSheetField", () => {
  it("should bring a float to the float32 nearest to it", () => {
    expect(toSheetField(ESheetProperty.LETTER_SIZE, 0, 0.48, NONE, false)).toBe(Math.fround(0.48));
    expect(toSheetField(ESheetProperty.PREVIEW_ZOOM, 0, 1.1, NONE, false)).toBe(Math.fround(1.1));
    expect(toSheetField(ESheetProperty.PREVIEW_ROTATION, 2, -55.3, NONE, false)).toBe(Math.fround(-55.3));
  });

  it("should add the offset to both numbers of a position", () => {
    expect(toSheetField(ESheetProperty.POSITION, 0, 8, { x: 200, y: 140 }, false)).toBe(208);
    expect(toSheetField(ESheetProperty.POSITION, 1, 4, { x: 200, y: 140 }, false)).toBe(144);
  });

  it("should add the offset before it brings the sum to a float32, once", () => {
    expect(toSheetField(ESheetProperty.POSITION, 0, 9.8, { x: 200.5, y: 0 }, false)).toBe(Math.fround(210.3));
    expect(toSheetField(ESheetProperty.POSITION, 0, 26.3, { x: 239.7, y: 0 }, false)).toBe(Math.fround(239.7 + 26.3));
  });

  it("should add the offset to the x of a text size that is a place, and never to its y", () => {
    expect(toSheetField(ESheetProperty.TEXT_SIZE, 0, 240, { x: 200, y: 140 }, true)).toBe(440);
    expect(toSheetField(ESheetProperty.TEXT_SIZE, 1, 12, { x: 200, y: 140 }, true)).toBe(12);
  });

  it("should leave the x of a text size that is a size as it is written", () => {
    expect(toSheetField(ESheetProperty.TEXT_SIZE, 0, 240, { x: 200, y: 140 }, false)).toBe(240);
  });

  it("should add no offset to a size, a scale, a rotation or a zoom", () => {
    const offset = { x: 200, y: 140 };

    expect(toSheetField(ESheetProperty.LETTER_SIZE, 0, 0.5, offset, true)).toBe(0.5);
    expect(toSheetField(ESheetProperty.PREVIEW_ROTATION, 0, 90, offset, true)).toBe(90);
    expect(toSheetField(ESheetProperty.PREVIEW_ZOOM, 0, 1, offset, true)).toBe(1);
    expect(toSheetField(ESheetProperty.ORIGIN, 0, 8, offset, true)).toBe(8);
  });

  it("should hold a number that is no float as it is written", () => {
    expect(toSheetField(ESheetProperty.SHADOW, 0, 1.5, NONE, false)).toBe(1.5);
    expect(toSheetField(ESheetProperty.PREVIEW_MODEL, 0, 0.1, NONE, false)).toBe(0.1);
    expect(toSheetField(ESheetProperty.COLOR, 0, 0xFF0000FF, { x: 5, y: 5 }, true)).toBe(0xFF0000FF);
  });

  it("should hold a text and a switch as they are", () => {
    expect(toSheetField(ESheetProperty.TEXT, 0, "Hello", NONE, false)).toBe("Hello");
    expect(toSheetField(ESheetProperty.USE_BOX, 0, true, NONE, false)).toBe(true);
  });

  it("should give a float too large for 32 bits as one that is not finite", () => {
    expect(toSheetField(ESheetProperty.LETTER_SIZE, 0, 1e39, NONE, false)).toBe(Number.POSITIVE_INFINITY);
    expect(toSheetField(ESheetProperty.POSITION, 0, 3e38, { x: 3e38, y: 0 }, false)).toBe(Number.POSITIVE_INFINITY);
  });

  it("should give a zero without a sign", () => {
    expect(Object.is(toSheetField(ESheetProperty.POSITION, 0, -200, { x: 200, y: 0 }, false), 0)).toBe(true);
    expect(Object.is(toSheetField(ESheetProperty.LETTER_SIZE, 0, -0, NONE, false), 0)).toBe(true);
  });
});

describe("toSheetTextDraw", () => {
  it("should fill everything that was not written from the defaults", () => {
    expect(toSheetTextDraw("a", "title", {})).toEqual({ id: "a", name: "title", ...DEFAULT_TEXTDRAW });
  });

  it("should give back the TextDraw its fields were taken from", () => {
    expect(toSheetTextDraw(CUSTOM.id, CUSTOM.name, getSheetFields(CUSTOM))).toEqual(CUSTOM);
  });

  it("should fill each number of a property on its own", () => {
    const textdraw = toSheetTextDraw("a", "title", { "position": [320, null], "preview-rotation": [undefined, 5], "preview-vehicle-colors": [null, 6] });

    expect(textdraw.position).toEqual({ x: 320, y: 0 });
    expect(textdraw.preview.rotation).toEqual({ x: 0, y: 5, z: 0 });
    expect(textdraw.preview.vehicleColors).toEqual([-1, 6]);
  });

  it("should take a property whose list is empty for one nobody wrote", () => {
    expect(toSheetTextDraw("a", "title", { "letter-size": [], "color": [] })).toEqual({ id: "a", name: "title", ...DEFAULT_TEXTDRAW });
  });

  it("should take a scope, an alignment or a font there is none of for one nobody wrote", () => {
    const textdraw = toSheetTextDraw("a", "title", { scope: [7], alignment: [0], font: [6] });

    expect(textdraw.scope).toBe(DEFAULT_TEXTDRAW.scope);
    expect(textdraw.alignment).toBe(DEFAULT_TEXTDRAW.alignment);
    expect(textdraw.font).toBe(DEFAULT_TEXTDRAW.font);
  });

  it("should make a TextDraw of its own, which shares nothing with the defaults", () => {
    const textdraw = toSheetTextDraw("a", "title", {});

    expect(textdraw.position).not.toBe(DEFAULT_TEXTDRAW.position);
    expect(textdraw.preview).not.toBe(DEFAULT_TEXTDRAW.preview);
    expect(textdraw.preview.vehicleColors).not.toBe(DEFAULT_TEXTDRAW.preview.vehicleColors);
  });
});
