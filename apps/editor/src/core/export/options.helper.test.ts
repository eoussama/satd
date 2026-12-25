import type { IExportSettings } from "../types/export.type.ts";

import { createTextDraw } from "@satd/model";
import { DEFAULT_EXPORT_OPTIONS, EAccentStyle, EColorStyle, EFloatStyle, ELineEnding, EPawnArgument, EPawnProperty, EPawnTarget, ESetterPolicy, EVariableShape, exportPawn } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { findKeptArguments, toExportOptions } from "./options.helper.ts";



const LOGO = createTextDraw({ id: "logo", name: "gLogo", position: { x: 0, y: 24 }, text: "Score: %d" });

const READ = {
  setters: [EPawnProperty.FONT, EPawnProperty.SHADOW],
  arguments: {
    [EPawnArgument.X]: { source: "HUD_X + offset", value: 0 },
    [EPawnArgument.TEXT]: { source: "\"Score: %d\", score", value: "Score: %d" },
  },
};

/**
 * @description
 * Make the settings of a project the TextDraw of the tests was imported into
 *
 * @param pawn - What differs from how a project is written by default
 * @returns The settings
 */
function settings(pawn: Partial<IExportSettings["pawn"]> = {}): IExportSettings {
  return { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, ...pawn }, read: { logo: READ } };
}

describe("the options code is written with", () => {
  it("should be the package's own until something is asked for", () => {
    const { explicit, verbatim, ...options } = toExportOptions(DEFAULT_EXPORT_SETTINGS, [LOGO]);

    expect({ ...options, explicit: { ...explicit }, verbatim: { ...verbatim } }).toEqual(DEFAULT_EXPORT_OPTIONS);
  });

  it("should each go over to the package as it is", () => {
    const asked = {
      target: EPawnTarget.SAMP,
      longNames: false,
      setters: ESetterPolicy.ALL,
      unknownDefaults: false,
      variables: EVariableShape.ARRAY,
      globalArray: "hud",
      playerArray: "playerHud",
      declarations: false,
      functions: true,
      functionName: "Hud",
      floatStyle: EFloatStyle.FIXED,
      decimals: 5,
      colorStyle: EColorStyle.DECIMAL,
      accents: EAccentStyle.RAW,
      indent: "  ",
      lineEnding: ELineEnding.CRLF,
    };

    expect(Object.keys(asked).sort()).toEqual(Object.keys(DEFAULT_EXPORT_OPTIONS).filter(key => key !== "explicit" && key !== "verbatim").sort());
    expect(toExportOptions({ ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, ...asked } }, [LOGO])).toMatchObject(asked);
    expect(toExportOptions(DEFAULT_EXPORT_SETTINGS, [LOGO])).not.toHaveProperty("keepsArguments");
  });

  it("should write back what imported code computed, and leave the setters it had to the settings", () => {
    const options = toExportOptions(settings(), [LOGO]);

    expect({ ...options.verbatim }).toEqual({ logo: { "position.x": "HUD_X + offset", "text": "\"Score: %d\", score" } });
    expect({ ...options.explicit }).toEqual({});
    expect(exportPawn([LOGO], options).code).toContain("gLogo = TextDrawCreate(HUD_X + offset, 24.0, \"Score: %d\", score);");
  });

  it("should write the setters of imported code again when that is asked for, and none of its arguments when that is not", () => {
    const options = toExportOptions(settings({ keepsArguments: false, keepsSetters: true }), [LOGO]);

    expect({ ...options.verbatim }).toEqual({});
    expect({ ...options.explicit }).toEqual({ logo: READ.setters });
    expect(exportPawn([LOGO], options).code).toContain("TextDrawFont(gLogo, TEXT_DRAW_FONT_1);\nTextDrawSetShadow(gLogo, 2);");
  });

  it("should write the value of the TextDraw once the user has set another than the import gave it", () => {
    expect(findKeptArguments({ ...LOGO, position: { x: 12, y: 24 } }, READ)).toEqual({ text: "\"Score: %d\", score" });
    expect(findKeptArguments(LOGO, { setters: [], arguments: {} })).toEqual({});
  });

  it("should find nothing for a TextDraw that is called what every object has something under", () => {
    const odd = createTextDraw({ id: "constructor", name: "odd" });

    expect(exportPawn([odd], toExportOptions(settings({ keepsSetters: true }), [odd])).code).toContain("new Text:odd;");
  });
});
