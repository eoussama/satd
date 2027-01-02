import type { IPawnHome } from "@satd/pawn";

import type { IExportSettings } from "../types/export.type.ts";

import { createDocument, createTextDraw, EPieceKind } from "@satd/model";
import { DEFAULT_EXPORT_OPTIONS, EAccentStyle, EColorStyle, EFloatStyle, ELineEnding, EPawnArgument, EPawnProperty, EPawnTarget, ESetterPolicy, EVariableShape, exportPawn } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { follow, GILDED, SHOP } from "../../test/palettes.ts";
import { putPiece } from "../../test/pieces.ts";
import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { toExportOptions } from "./package.helper.ts";



const LOGO = createTextDraw({ id: "logo", name: "gLogo", position: { x: 0, y: 24 }, text: "Score: %d" });

const READ = {
  setters: [EPawnProperty.FONT, EPawnProperty.SHADOW],
  arguments: {
    [EPawnArgument.X]: { source: "HUD_X + offset", value: 0 },
    [EPawnArgument.TEXT]: { source: "\"Score: %d\", score", value: "Score: %d" },
  },
};

const HOME: IPawnHome = { handle: "td[0]", player: null, setter: null, players: [], declaration: "new Text:td[4]", turn: 0, isCopy: false, array: { place: 0, size: 4, taken: [] } };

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
    expect({ ...toExportOptions(DEFAULT_EXPORT_SETTINGS, []), taken: [], hoverColor: DEFAULT_EXPORT_OPTIONS.hoverColor }).toEqual(DEFAULT_EXPORT_OPTIONS);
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
      gamemode: true,
      comments: false,
      floatStyle: EFloatStyle.FIXED,
      decimals: 5,
      colorStyle: EColorStyle.DECIMAL,
      accents: EAccentStyle.RAW,
      indent: "  ",
      lineEnding: ELineEnding.CRLF,
    };

    expect(Object.keys(asked).sort()).toEqual(Object.keys(DEFAULT_EXPORT_OPTIONS).filter(key => !["defines", "design", "explicit", "groups", "homes", "hoverColor", "named", "pieces", "taken", "verbatim"].includes(key)).sort());
    expect(toExportOptions({ ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, ...asked } }, [LOGO])).toMatchObject(asked);
    expect(toExportOptions(DEFAULT_EXPORT_SETTINGS, [LOGO])).not.toHaveProperty("keepsArguments");
  });

  it("should write back what imported code computed, and leave the setters it had to the settings", () => {
    const options = toExportOptions(settings(), [LOGO]);

    expect(options.verbatim).toEqual({ logo: { "position.x": "HUD_X + offset", "text": "\"Score: %d\", score" } });
    expect(options.explicit).toEqual({});
    expect(exportPawn([LOGO], options).code).toContain("gLogo = TextDrawCreate(HUD_X + offset, 24.0, \"Score: %d\", score);");
  });

  it("should write the setters of imported code again when that is asked for, and none of its arguments when that is not", () => {
    const options = toExportOptions(settings({ keepsArguments: false, keepsSetters: true }), [LOGO]);

    expect(options.verbatim).toEqual({});
    expect(options.explicit).toEqual({ logo: READ.setters });
    expect(exportPawn([LOGO], options).code).toContain("TextDrawFont(gLogo, TEXT_DRAW_FONT_1);\nTextDrawSetShadow(gLogo, 2);");
  });

  it("should have what the script keeps each TextDraw of the document in, for the ones that are written to be named among them", () => {
    const other = createTextDraw({ id: "other", name: "gOther" });
    const old = createTextDraw({ id: "old", name: "gOld" });
    const read = { logo: { ...READ, home: HOME }, other: { ...READ, home: { ...HOME, handle: "td[1]" } }, old: READ };
    const options = toExportOptions({ ...settings(), read }, [LOGO], [LOGO, other, old]);

    expect(options.homes).toEqual({ logo: HOME, other: { ...HOME, handle: "td[1]" } });
    expect(options.design).toEqual([LOGO, other, old]);
    expect(toExportOptions({ ...settings(), read }, [LOGO]).design).toEqual([LOGO]);
  });

  it("should have the colors of the palettes and what goes by them only where they are written by their names", () => {
    const gold = createTextDraw({ id: "gold", name: "gold", ...GILDED, boxColor: 0x10141F05, named: { ...GILDED.named, boxColor: follow("ink", 5) } });
    const { defines = [], named } = toExportOptions({ ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, paletteColors: EPaletteColors.NAMES } }, [LOGO, gold], undefined, [], [SHOP]);

    expect(defines.map(({ heading, name, value }) => [heading, name, value])).toEqual([["Los Santos", "gold", 0xF2C14EFF], ["Los Santos", "ink", 0x10141FFF]]);
    expect(named).toEqual({ gold: { [EPawnArgument.COLOR]: { define: defines[0]?.key }, [EPawnArgument.BOX_COLOR]: { define: defines[1]?.key, alpha: 5 } } });
    expect(toExportOptions(DEFAULT_EXPORT_SETTINGS, [LOGO, gold], undefined, [], [SHOP])).toMatchObject({ defines: [], named: {} });
  });

  it("should have what the colors of something ready-made go by, for what is said over it", () => {
    const { groups } = putPiece(createDocument({ name: "Shop" }), EPieceKind.RADIAL);
    const painted = groups.map(({ piece, ...group }) => ({ ...group, ...piece === undefined ? null : { piece: { ...piece, named: { color: follow("gold"), background: follow("ink", 5) } } } }));
    const init = { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, paletteColors: EPaletteColors.NAMES } };
    const { defines = [], pieces } = toExportOptions(init, [], undefined, painted, [SHOP]);

    expect(pieces).toEqual({ radial: { color: { define: defines[0]?.key }, background: { define: defines[1]?.key, alpha: 5 } } });
    expect(toExportOptions(DEFAULT_EXPORT_SETTINGS, [], undefined, painted, [SHOP]).pieces).toEqual({});
    expect(toExportOptions(init, [], undefined, groups, [SHOP]).pieces).toEqual({});
  });

  it("should find nothing for a TextDraw that is called what every object has something under", () => {
    const odd = createTextDraw({ id: "constructor", name: "odd" });

    expect(exportPawn([odd], toExportOptions(settings({ keepsSetters: true }), [odd])).code).toContain("new Text:odd;");
  });
});
