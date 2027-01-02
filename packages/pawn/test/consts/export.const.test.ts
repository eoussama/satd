import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_OPTIONS, MAX_LINE_LENGTH, PREVIEW_PROPERTIES, SAMP_UNKNOWN_DEFAULTS, SPRITE_PROPERTIES, TEXT_PROPERTIES } from "../../src/consts/export.const.ts";
import { SETTER_ORDER } from "../../src/consts/native.const.ts";
import { EPawnProperty } from "../../src/enums/property.enum.ts";
import { isPawnName } from "../../src/helpers/name.helper.ts";



describe("the default export options", () => {
  it("should write for open.mp, in the forms that are exact and cannot go wrong", () => {
    expect(DEFAULT_EXPORT_OPTIONS).toEqual({
      target: "open.mp",
      longNames: true,
      setters: "changed",
      unknownDefaults: true,
      variables: "named",
      globalArray: "GlobalTextDraws",
      playerArray: "PlayerTextDraws",
      declarations: true,
      functions: false,
      functionName: "TextDraws",
      gamemode: false,
      hoverColor: 0xFFFFFFFF,
      comments: true,
      floatStyle: "shortest",
      decimals: 3,
      colorStyle: "hex",
      accents: "escaped",
      indent: "\t",
      lineEnding: "\n",
      explicit: {},
      verbatim: {},
      defines: [],
      named: {},
      pieces: {},
      taken: [],
      homes: {},
      design: [],
      groups: [],
    });
  });

  it("should name the arrays and the functions with valid symbols", () => {
    expect(isPawnName(DEFAULT_EXPORT_OPTIONS.globalArray)).toBe(true);
    expect(isPawnName(DEFAULT_EXPORT_OPTIONS.playerArray)).toBe(true);
    expect(isPawnName(`CreateGlobal${DEFAULT_EXPORT_OPTIONS.functionName}`)).toBe(true);
  });
});

describe("the longest line", () => {
  it("should be the 4094 characters the compiler reads of a line, its ending among them", () => {
    expect(MAX_LINE_LENGTH).toBe(4094);
  });
});

describe("what SA-MP's defaults are not known for", () => {
  it("should be whether a TextDraw can be clicked and the three setters of a model preview, which the older SA-MP server does not have", () => {
    expect(SAMP_UNKNOWN_DEFAULTS).toEqual([EPawnProperty.SELECTABLE, EPawnProperty.PREVIEW_MODEL, EPawnProperty.PREVIEW_ROTATION, EPawnProperty.PREVIEW_VEHICLE_COLORS]);
    expect(SAMP_UNKNOWN_DEFAULTS).toEqual(SETTER_ORDER.slice(11));
  });

  it("should be read by a model preview, all of them, and by a text and a sprite for the click alone", () => {
    expect(SAMP_UNKNOWN_DEFAULTS.filter(property => PREVIEW_PROPERTIES.includes(property))).toEqual(SAMP_UNKNOWN_DEFAULTS);
    expect(SAMP_UNKNOWN_DEFAULTS.filter(property => TEXT_PROPERTIES.includes(property))).toEqual([EPawnProperty.SELECTABLE]);
    expect(SAMP_UNKNOWN_DEFAULTS.filter(property => SPRITE_PROPERTIES.includes(property))).toEqual([EPawnProperty.SELECTABLE]);
  });
});

describe("what the game reads of each kind", () => {
  it("should be every setter but the three of a model preview, for a text", () => {
    expect(TEXT_PROPERTIES).toEqual(SETTER_ORDER.slice(0, 12));
  });

  it("should be the size, the tint, the font and the click, for a sprite", () => {
    expect(SPRITE_PROPERTIES).toEqual([EPawnProperty.TEXT_SIZE, EPawnProperty.COLOR, EPawnProperty.FONT, EPawnProperty.SELECTABLE]);
  });

  it("should be what a sprite has, the background color and the three setters of its own, for a model preview", () => {
    expect(PREVIEW_PROPERTIES).toEqual([...SPRITE_PROPERTIES.slice(0, 2), EPawnProperty.BACKGROUND_COLOR, ...SPRITE_PROPERTIES.slice(2), ...SETTER_ORDER.slice(12)]);
  });

  it("should list the properties of each kind in the order their setters are written", () => {
    for (const properties of [TEXT_PROPERTIES, SPRITE_PROPERTIES, PREVIEW_PROPERTIES]) {
      expect(SETTER_ORDER.filter(property => properties.includes(property))).toEqual(properties);
    }
  });

  it("should read the font of every kind", () => {
    for (const properties of [TEXT_PROPERTIES, SPRITE_PROPERTIES, PREVIEW_PROPERTIES]) {
      expect(properties).toContain(EPawnProperty.FONT);
    }
  });
});
