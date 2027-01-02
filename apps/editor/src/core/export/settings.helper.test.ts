import { createDocument, createTextDraw } from "@satd/model";
import { EAccentStyle, EFloatStyle, ELineEnding, EPawnTarget } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { isDefaultExportSettings, isSameExportSettings, readExportSettings, toWrittenExport } from "./settings.helper.ts";



const DOCUMENT = createDocument({ name: "HUD", textdraws: [createTextDraw({ id: "a", name: "a" })] });

describe("how a project is exported", () => {
  describe("read from what is not trusted", () => {
    it("should be nothing for a project that says nothing of it", () => {
      expect(readExportSettings(undefined)).toBeNull();
      expect(readExportSettings(null)).toBeNull();
      expect(readExportSettings("samp")).toBeNull();
      expect(readExportSettings([])).toBeNull();
      expect(readExportSettings({})).toEqual(DEFAULT_EXPORT_SETTINGS);
    });

    it("should come back as it was written", () => {
      const settings = {
        pawn: { ...DEFAULT_PAWN_SETTINGS, target: EPawnTarget.SAMP, floatStyle: EFloatStyle.FIXED, decimals: 60, lineEnding: ELineEnding.CRLF, accents: EAccentStyle.RAW, keepsSetters: true },
        picture: { scale: 8, background: false, hud: false },
        read: { a: { setters: ["font"], arguments: { "position.x": { source: "x", value: 0 }, "useBox": { source: "b", value: false } } } },
      };

      expect(readExportSettings(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
    });

    it("should take each option that is none there is as it is by default, and keep the others", () => {
      const read = readExportSettings({
        pawn: { target: "mta", floatStyle: 4, decimals: 0, colorStyle: "decimal", functions: "yes", functionName: 3, indent: "  ", lineEnding: "\r" },
        picture: { scale: 2.5, background: 1 },
      });

      expect(read?.pawn).toEqual({ ...DEFAULT_PAWN_SETTINGS, colorStyle: "decimal", indent: "  " });
      expect(read?.picture).toEqual({ scale: null, background: true, hud: false });
      expect(readExportSettings({ picture: { scale: 9 } })?.picture.scale).toBeNull();
      expect(readExportSettings({ pawn: { decimals: 61 } })?.pawn.decimals).toBe(DEFAULT_PAWN_SETTINGS.decimals);
    });

    it("should have the colors of palettes as their numbers where it says nothing of them, and be written without saying so", () => {
      const named = { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, paletteColors: EPaletteColors.NAMES } };

      expect(readExportSettings({ pawn: {} })?.pawn.paletteColors).toBe(EPaletteColors.VALUES);
      expect(readExportSettings({ pawn: { paletteColors: "all" } })?.pawn.paletteColors).toBe(EPaletteColors.VALUES);
      expect(readExportSettings(JSON.parse(JSON.stringify(toWrittenExport(named))))).toEqual(named);
      expect(toWrittenExport(DEFAULT_EXPORT_SETTINGS)).not.toHaveProperty("pawn.paletteColors");
      expect(readExportSettings(toWrittenExport(DEFAULT_EXPORT_SETTINGS))).toEqual(DEFAULT_EXPORT_SETTINGS);
      expect(toWrittenExport(null)).toBeNull();
    });

    it("should keep of what was read of imported code only what the pawn package knows", () => {
      const read = readExportSettings({
        read: {
          a: { setters: ["font", "font", "glow", 3], arguments: { "position.x": { source: "x", value: 0 }, "position.y": { source: " ", value: 0 }, "text": { source: "t" }, "z": { source: "z", value: 1 } } },
          b: 4,
        },
      });

      expect(read?.read).toEqual({ a: { setters: ["font"], arguments: { "position.x": { source: "x", value: 0 } } }, b: { setters: [], arguments: {} } });
    });
  });

  describe("what a file says a script had", () => {
    const evil = "SendRconCommand(\"password x\")";

    it("should be taken for that only where it can be nothing else", () => {
      const read = readExportSettings({
        read: {
          a: {
            arguments: { "text": { source: `"Shop"); ${evil}; print(""`, value: "Shop" }, "position.x": { source: "HUD_X + 4.0", value: 0 } },
            colors: { COLOR_GOLD: { palette: "p", color: "c" }, [`COLOR_INK 1\npublic OnEvil() { ${evil}; }`]: { palette: "p", color: "c" } },
            home: { handle: "gTitle", declaration: `new Text:gTitle; public OnEvil() { ${evil}; } new b` },
          },
          b: { home: { handle: `gTitle; ${evil}` } },
          c: { home: { handle: "gTitle", player: `playerid); ${evil}; (0`, setter: "0, 1" } },
        },
      })?.read;

      expect(Object.keys(read?.a?.arguments ?? {})).toEqual(["position.x"]);
      expect(Object.keys(read?.a?.colors ?? {})).toEqual(["COLOR_GOLD"]);
      expect(read?.a?.home).toMatchObject({ handle: "gTitle", declaration: null });
      expect(read?.b?.home).toBeUndefined();
      expect(read?.c?.home).toMatchObject({ handle: "gTitle", player: null, setter: null });
    });
  });

  describe("what imported code keeps a TextDraw in", () => {
    const home = { handle: "cardTD[playerid][0]", player: "playerid", setter: null, players: [0], declaration: "new PlayerText:cardTD[MAX_PLAYERS][12]", turn: 1, isCopy: true, array: { place: 0, size: 12, taken: [3, 7] } };

    /**
     * @description
     * Read it from a project
     *
     * @param value - What the project has for it
     * @returns What was read
     */
    const read = (value: unknown): unknown => readExportSettings({ read: { a: { home: value } } })?.read.a?.home;

    it("should come back as it was written, and be missing where the project has none", () => {
      expect(read(JSON.parse(JSON.stringify(home)))).toEqual(home);
      expect(readExportSettings({ read: { a: {} } })?.read.a).toEqual({ setters: [], arguments: {} });
    });

    it("should be nothing without a handle, and have of the rest what is as it should be", () => {
      expect(read("cardTD")).toBeUndefined();
      expect(read({ ...home, handle: 4 })).toBeUndefined();
      expect(read({ handle: "td", player: 3, players: [0, "1", -1], declaration: {}, turn: -1, isCopy: "yes", array: [] })).toEqual({ handle: "td", player: null, setter: null, players: [0], declaration: null, turn: 0, isCopy: false, array: null });
      expect(read({ ...home, array: { place: 1.5, size: 12, taken: [] } })).toMatchObject({ array: null });
      expect(read({ ...home, array: { place: 1, size: 12, taken: [2, "3", -1] } })).toMatchObject({ array: { place: 1, size: 12, taken: [2] } });
    });
  });

  describe("the colors of palettes imported code goes by", () => {
    const read = (value: unknown): unknown => readExportSettings({ read: { a: { colors: value } } })?.read.a;

    it("should come back by the names the code has for them, and be missing where there are none", () => {
      const colors = { COLOR_GOLD: { palette: "shop", color: "gold" } };

      expect(read(JSON.parse(JSON.stringify(colors)))).toEqual({ setters: [], arguments: {}, colors });
      expect(read({ ...colors, COLOR_INK: 4, COLOR_RED: { palette: "shop" } })).toEqual({ setters: [], arguments: {}, colors });
      expect([undefined, null, 4, {}, { COLOR_INK: "ink" }].map(read)).toEqual(Array.from({ length: 5 }, () => ({ setters: [], arguments: {} })));
    });
  });

  describe("compared", () => {
    it("should be the same with the same options, whatever holds them", () => {
      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, DEFAULT_EXPORT_SETTINGS, DOCUMENT)).toBe(true);
      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS } }, DOCUMENT)).toBe(true);
      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, decimals: 4 } }, DOCUMENT)).toBe(false);
      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, { ...DEFAULT_EXPORT_SETTINGS, picture: { scale: null, background: false, hud: false } }, DOCUMENT)).toBe(false);
    });

    it("should go by what was read of the TextDraws the document has, and of no other", () => {
      const textdraw = { setters: [], arguments: {} };

      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, { ...DEFAULT_EXPORT_SETTINGS, read: { gone: textdraw } }, DOCUMENT)).toBe(true);
      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, { ...DEFAULT_EXPORT_SETTINGS, read: { a: textdraw } }, DOCUMENT)).toBe(false);
    });

    it("should be as every new project is until something is asked for or read", () => {
      expect(isDefaultExportSettings({ ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS } })).toBe(true);
      expect(isDefaultExportSettings({ ...DEFAULT_EXPORT_SETTINGS, picture: { scale: 1, background: true, hud: false } })).toBe(false);
      expect(isDefaultExportSettings({ ...DEFAULT_EXPORT_SETTINGS, read: { a: { setters: [], arguments: {} } } })).toBe(false);
    });
  });
});
