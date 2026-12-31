import type { ITextDraw } from "@satd/model";

import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { ARGUMENT_NAMES, EPawnArgument, exportPawn, getArgumentValue } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { ALIGNMENT_FIELD, COLOR_FIELDS, EVEN_WIDTHS_FIELD, FONT_FIELD, FONT_TITLES, KIND_COLOR_FIELDS, NUMBER_FIELDS, TEXT_FIELD, TOGGLE_FIELDS } from "./fields.const.ts";



const TEXTDRAW = createTextDraw({
  id: "a",
  name: "A",
  position: { x: 1, y: 2 },
  letterSize: { x: 3, y: 4 },
  textSize: { x: 5, y: 6 },
  outline: 7,
  shadow: 8,
  color: 0x11111111,
  boxColor: 0x22222222,
  backgroundColor: 0x33333333,
  preview: { model: 9, rotation: { x: 10, y: 11, z: 12 }, zoom: 13, vehicleColors: [14, 15] },
});

describe("the fields of a TextDraw", () => {
  it("should read each number from its own place", () => {
    const values = Object.values(NUMBER_FIELDS).map(field => field.read(TEXTDRAW));

    expect(values).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  });

  it("should write each number to the place it reads from, and change nothing else", () => {
    for (const field of Object.values(NUMBER_FIELDS)) {
      const written = field.write(TEXTDRAW, 99);
      const others = Object.values(NUMBER_FIELDS).filter(other => other !== field);

      expect(field.read(written)).toBe(99);
      expect(others.map(other => other.read(written))).toEqual(others.map(other => other.read(TEXTDRAW)));
      expect(field.write(written, field.read(TEXTDRAW))).toEqual(TEXTDRAW);
    }
  });

  it("should leave the TextDraw it writes from as it was", () => {
    NUMBER_FIELDS.rotationZ.write(TEXTDRAW, 99);
    NUMBER_FIELDS.vehicleColor1.write(TEXTDRAW, 99);

    expect(TEXTDRAW.preview.rotation.z).toBe(12);
    expect(TEXTDRAW.preview.vehicleColors).toEqual([14, 15]);
  });

  it("should keep the shadow and the outline to the whole numbers 8 bits hold, and the model and vehicle colors to those 16 hold", () => {
    for (const field of [NUMBER_FIELDS.shadow, NUMBER_FIELDS.outline]) {
      expect(field).toMatchObject({ min: -128, max: 127, integer: true });
    }

    for (const field of [NUMBER_FIELDS.model, NUMBER_FIELDS.vehicleColor1, NUMBER_FIELDS.vehicleColor2]) {
      expect(field).toMatchObject({ min: -32768, max: 32767, integer: true });
    }
  });

  it("should step the letter size by a hundredth, and a position by a unit", () => {
    expect(NUMBER_FIELDS.letterX.step).toBe(0.01);
    expect(NUMBER_FIELDS.positionX.step).toBe(1);
  });

  it("should read and write each color", () => {
    expect(Object.values(COLOR_FIELDS).map(field => field.read(TEXTDRAW))).toEqual([0x11111111, 0x22222222, 0x33333333]);

    for (const field of Object.values(COLOR_FIELDS)) {
      expect(field.read(field.write(TEXTDRAW, 0xABCDEF01))).toBe(0xABCDEF01);
      expect(field.write(field.write(TEXTDRAW, 0xABCDEF01), field.read(TEXTDRAW))).toEqual(TEXTDRAW);
    }
  });

  it("should read and write what is on or off", () => {
    for (const field of Object.values(TOGGLE_FIELDS)) {
      const flipped = field.write(TEXTDRAW, !field.read(TEXTDRAW));

      expect(field.read(flipped)).toBe(!field.read(TEXTDRAW));
      expect(field.write(flipped, field.read(TEXTDRAW))).toEqual(TEXTDRAW);
    }
  });

  it("should turn the game's proportional around for even letter widths, both ways, and leave everything else", () => {
    for (const proportional of [true, false]) {
      const textdraw = { ...TEXTDRAW, proportional };

      expect(EVEN_WIDTHS_FIELD.read(textdraw)).toBe(!proportional);
      expect(EVEN_WIDTHS_FIELD.write(textdraw, true)).toEqual({ ...TEXTDRAW, proportional: false });
      expect(EVEN_WIDTHS_FIELD.write(textdraw, false)).toEqual({ ...TEXTDRAW, proportional: true });
      expect(EVEN_WIDTHS_FIELD.write(textdraw, EVEN_WIDTHS_FIELD.read(textdraw))).toEqual(textdraw);
    }
  });

  it("should be written in Pawn as the game has it, with even letter widths on and off", () => {
    const code = (textdraw: ITextDraw): string => exportPawn([textdraw]).code;

    expect(code(EVEN_WIDTHS_FIELD.write(TEXTDRAW, true))).toMatch(/TextDrawSetProportional\(\w+, (?:0|false)\);/);
    expect(code(EVEN_WIDTHS_FIELD.write(TEXTDRAW, false))).not.toMatch(/TextDrawSetProportional\(\w+, (?:0|false)\);/);
  });

  it("should have each color that is another thing for each kind be of that kind alone", () => {
    const kinds = [createTextDraw({ id: "t", name: "t" }), createTextDraw({ id: "s", name: "s", font: EFont.SPRITE }), createTextDraw({ id: "m", name: "m", font: EFont.PREVIEW })];

    expect(Object.fromEntries(Object.entries(KIND_COLOR_FIELDS).map(([name, field]) => [name, kinds.filter(field.isOf).map(textdraw => textdraw.id)]))).toEqual({ text: ["t"], sprite: ["s"], model: ["m"], edge: ["t"], behind: ["m"] });
  });

  it("should read and write the text, the font and the alignment", () => {
    expect(TEXT_FIELD.read(TEXT_FIELD.write(TEXTDRAW, "~r~Wasted"))).toBe("~r~Wasted");
    expect(FONT_FIELD.read(FONT_FIELD.write(TEXTDRAW, EFont.SPRITE))).toBe(EFont.SPRITE);
    expect(ALIGNMENT_FIELD.read(ALIGNMENT_FIELD.write(TEXTDRAW, EAlignment.RIGHT))).toBe(EAlignment.RIGHT);
    expect(TEXT_FIELD.write(TEXT_FIELD.write(TEXTDRAW, "x"), TEXTDRAW.text)).toEqual(TEXTDRAW);
  });

  it("should name a field in full, and a change of it", () => {
    for (const field of [...Object.values(NUMBER_FIELDS), ...Object.values(COLOR_FIELDS), ...Object.values(TOGGLE_FIELDS)]) {
      expect(field.title).not.toBe("");
      expect(field.action).not.toBe("");
    }
  });

  it("should call the four fonts that draw text by the names open.mp gives them", () => {
    expect(Object.values(FONT_TITLES)).toEqual(["Beckett Regular", "Aharoni Bold", "Bank Gothic", "Pricedown", "Sprite", "Model preview"]);
  });

  it("should be called what a script's value for them is called where something is said of it, but for the capital", () => {
    const changed: ReadonlyArray<readonly [title: string, textdraw: ITextDraw]> = [
      ...Object.values(NUMBER_FIELDS).map(field => [field.title, field.write(TEXTDRAW, 99)] as const),
      ...Object.values(COLOR_FIELDS).map(field => [field.title, field.write(TEXTDRAW, 0x44444444)] as const),
      ...Object.values(TOGGLE_FIELDS).map(field => [field.title, field.write(TEXTDRAW, !field.read(TEXTDRAW))] as const),
      [TEXT_FIELD.title, TEXT_FIELD.write(TEXTDRAW, "Other")],
      [FONT_FIELD.title, FONT_FIELD.write(TEXTDRAW, EFont.PRICEDOWN)],
      // The numbers a text keeps its place by at another side go along with the side (core/properties/alignment.helper.ts).
      [ALIGNMENT_FIELD.title, { ...TEXTDRAW, alignment: ALIGNMENT_FIELD.write(TEXTDRAW, EAlignment.RIGHT).alignment }],
    ];

    for (const argument of Object.values(EPawnArgument)) {
      const titles = changed.filter(([, textdraw]) => getArgumentValue(textdraw, argument) !== getArgumentValue(TEXTDRAW, argument)).map(([title]) => title.toLowerCase());

      expect(titles).toEqual([ARGUMENT_NAMES[argument]]);
    }
  });
});
