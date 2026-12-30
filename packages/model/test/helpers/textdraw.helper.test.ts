import type { ITextDraw } from "../../src/types/textdraw.type.ts";

import { describe, expect, it } from "vitest";

import { DEFAULT_TEXTDRAW } from "../../src/consts/textdraw.const.ts";
import { EAlignment } from "../../src/enums/alignment.enum.ts";
import { EFont } from "../../src/enums/font.enum.ts";
import { EScope } from "../../src/enums/scope.enum.ts";
import { createTextDraw, moveTextDraw } from "../../src/helpers/textdraw.helper.ts";



/**
 * @description
 * A TextDraw that differs from the defaults in every field
 */
const CUSTOM: ITextDraw = {
  id: "b",
  name: "gSpeedometer",
  group: "panel",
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

  it("should bring a position, a size, a rotation and a zoom to the float32 nearest to what it is given", () => {
    const textdraw = createTextDraw({
      id: "a",
      name: "gFloats",
      position: { x: 317.8, y: 0.1 },
      letterSize: { x: 0.3, y: 1.2 },
      textSize: { x: 100.1, y: 33.3 },
      preview: { rotation: { x: 0.1, y: -22.3, z: 359.9 }, zoom: 0.7 },
    });

    expect(textdraw.position).toEqual({ x: Math.fround(317.8), y: Math.fround(0.1) });
    expect(textdraw.letterSize).toEqual({ x: Math.fround(0.3), y: Math.fround(1.2) });
    expect(textdraw.textSize).toEqual({ x: Math.fround(100.1), y: Math.fround(33.3) });
    expect(textdraw.preview.rotation).toEqual({ x: Math.fround(0.1), y: Math.fround(-22.3), z: Math.fround(359.9) });
    expect(textdraw.preview.zoom).toBe(Math.fround(0.7));
    expect(textdraw.position.x).not.toBe(317.8);
  });

  it("should hold the letter size a script passes as 0.48 as the default one, which is the same float32", () => {
    expect(createTextDraw({ id: "a", name: "gTitle", letterSize: { x: 0.48, y: 1.12 } })).toEqual(createTextDraw({ id: "a", name: "gTitle" }));
    expect(createTextDraw({ id: "a", name: "gTitle", letterSize: { x: 0.48, y: 1.12 } }).letterSize).toEqual(DEFAULT_TEXTDRAW.letterSize);
  });

  it("should leave a TextDraw it created as it is when it creates one from it again", () => {
    const textdraw = createTextDraw({ id: "a", name: "gFloats", position: { x: 317.8, y: 0.1 }, letterSize: { x: 0.3, y: 1.2 }, preview: { zoom: 0.7 } });

    expect(createTextDraw(textdraw)).toEqual(textdraw);
  });

  it("should hold a zero without a sign, in a float, a whole number and a color", () => {
    const textdraw = createTextDraw({
      id: "a",
      name: "gZero",
      position: { x: -0, y: -1e-60 },
      letterSize: { x: -0, y: 0 },
      textSize: { x: -0, y: -0 },
      color: -0,
      boxColor: -0,
      shadow: -0,
      outline: -0,
      backgroundColor: -0,
      preview: { model: -0, rotation: { x: -0, y: -0, z: -0 }, zoom: -0, vehicleColors: [-0, -0] },
    });
    const { backgroundColor, boxColor, color, letterSize, outline, position, preview, shadow, textSize } = textdraw;
    const floats = [position.x, position.y, letterSize.x, letterSize.y, textSize.x, textSize.y, preview.rotation.x, preview.rotation.y, preview.rotation.z, preview.zoom];
    const wholes = [color, boxColor, shadow, outline, backgroundColor, preview.model, ...preview.vehicleColors];

    expect(floats).toHaveLength(10);
    expect(wholes).toHaveLength(8);
    expect([...floats, ...wholes].filter(value => !Object.is(value, 0))).toEqual([]);
  });

  it("should hold a zero it is not given a sign for as it is", () => {
    const textdraw = createTextDraw({ id: "a", name: "gZero", color: 0, shadow: 0, preview: { model: 0, vehicleColors: [0, 0] } });

    expect([textdraw.color, textdraw.shadow, textdraw.preview.model, ...textdraw.preview.vehicleColors].filter(value => !Object.is(value, 0))).toEqual([]);
  });

  it("should leave the whole numbers as they are given, also where the game cannot hold them", () => {
    const textdraw = createTextDraw({
      id: "a",
      name: "gWhole",
      color: 0xE1E1E1FF,
      boxColor: -1,
      backgroundColor: 0x1FFFFFFFF,
      shadow: 300,
      outline: 1.5,
      preview: { model: 70000, vehicleColors: [0.1, 99999] },
    });

    expect(textdraw.color).toBe(0xE1E1E1FF);
    expect(Math.fround(textdraw.color)).not.toBe(textdraw.color);
    expect(textdraw.boxColor).toBe(-1);
    expect(textdraw.backgroundColor).toBe(0x1FFFFFFFF);
    expect(textdraw.shadow).toBe(300);
    expect(textdraw.outline).toBe(1.5);
    expect(textdraw.preview.model).toBe(70000);
    expect(textdraw.preview.vehicleColors).toEqual([0.1, 99999]);
  });

  it("should make a number too large for a float32 one that is not finite, and keep one that is not a number", () => {
    const textdraw = createTextDraw({ id: "a", name: "gHuge", position: { x: 1e39, y: -1e39 }, textSize: { x: Number.NaN, y: 3.4028234663852886e38 } });

    expect(textdraw.position).toEqual({ x: Number.POSITIVE_INFINITY, y: Number.NEGATIVE_INFINITY });
    expect(textdraw.textSize).toEqual({ x: Number.NaN, y: 3.4028234663852886e38 });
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

describe("a part of a prefab", () => {
  it("should say which part it is and what of it is its own, and nothing where it is none", () => {
    expect(createTextDraw({ id: "a", name: "a", part: "label", own: ["text"] })).toMatchObject({ part: "label", own: ["text"] });
    expect(createTextDraw({ id: "a", name: "a", part: "label", own: [] })).not.toHaveProperty("own");
    expect(createTextDraw({ id: "a", name: "a", own: ["text"] })).not.toHaveProperty("own");
    expect(createTextDraw({ id: "a", name: "a" })).not.toHaveProperty("part");
  });

  it("should share nothing with what it is created from", () => {
    const own = ["text" as const];
    const textdraw = createTextDraw({ id: "a", name: "a", part: "label", own });

    expect(textdraw.own).not.toBe(own);
  });
});

describe("moveTextDraw", () => {
  it("should add the offset to its position", () => {
    const textdraw = createTextDraw({ id: "a", name: "A", position: { x: 10, y: 20 } });

    expect(moveTextDraw(textdraw, { x: 5, y: -8 }).position).toEqual({ x: 15, y: 12 });
  });

  it("should keep what it moves to in the 32 bits the game holds a number in", () => {
    const textdraw = createTextDraw({ id: "a", name: "A", position: { x: 0.1, y: 0.2 }, textSize: { x: 0.1, y: 30 } });
    const moved = moveTextDraw(textdraw, { x: 0.2, y: 0.1 });

    expect(moved.position).toEqual({ x: Math.fround(Math.fround(0.1) + 0.2), y: Math.fround(Math.fround(0.2) + 0.1) });
    expect(moved.textSize.x).toBe(Math.fround(Math.fround(0.1) + 0.2));
    expect(Math.fround(moved.position.x)).toBe(moved.position.x);
  });

  it("should move the x of the text size of text aligned to the left or to the right along, which is a place on the canvas", () => {
    const left = createTextDraw({ id: "a", name: "A", position: { x: 10, y: 20 }, textSize: { x: 110, y: 30 } });
    const right = { ...left, alignment: EAlignment.RIGHT };

    expect(moveTextDraw(left, { x: 5, y: -8 }).textSize).toEqual({ x: 115, y: 30 });
    expect(moveTextDraw(right, { x: -10, y: 4 }).textSize).toEqual({ x: 100, y: 30 });
  });

  it("should leave an x of the text size that is still the one the game starts with, which nobody set", () => {
    const text = createTextDraw({ id: "a", name: "A", position: { x: 10, y: 20 } });

    expect(moveTextDraw(text, { x: 5, y: -8 }).textSize).toBe(text.textSize);
    expect(moveTextDraw({ ...text, alignment: EAlignment.RIGHT }, { x: 5, y: -8 }).textSize).toBe(text.textSize);
  });

  it("should leave the text size of centered text, of a sprite and of a model preview, which is a size", () => {
    const init = { id: "a", name: "A", position: { x: 10, y: 20 }, textSize: { x: 110, y: 30 } };

    expect(moveTextDraw(createTextDraw({ ...init, alignment: EAlignment.CENTER }), { x: 5, y: 5 }).textSize).toEqual({ x: 110, y: 30 });
    expect(moveTextDraw(createTextDraw({ ...init, font: EFont.SPRITE }), { x: 5, y: 5 }).textSize).toEqual({ x: 110, y: 30 });
    expect(moveTextDraw(createTextDraw({ ...init, font: EFont.PREVIEW }), { x: 5, y: 5 }).textSize).toEqual({ x: 110, y: 30 });
  });

  it("should keep everything else, and leave the TextDraw it is given alone", () => {
    const textdraw = createTextDraw({ id: "a", name: "A", alignment: EAlignment.CENTER, position: { x: 10, y: 20 } });
    const moved = moveTextDraw(textdraw, { x: 5, y: 5 });

    expect({ ...moved, position: textdraw.position }).toEqual(textdraw);
    expect(textdraw.position).toEqual({ x: 10, y: 20 });
  });
});
