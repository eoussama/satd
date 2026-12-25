import { createDocument, createTextDraw } from "@satd/model";
import { EAccentStyle, EFloatStyle, ELineEnding, EPawnTarget } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { isDefaultExportSettings, isSameExportSettings, readExportSettings } from "./settings.helper.ts";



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
        picture: { scale: 8, background: false },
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
      expect(read?.picture).toEqual({ scale: null, background: true });
      expect(readExportSettings({ picture: { scale: 9 } })?.picture.scale).toBeNull();
      expect(readExportSettings({ pawn: { decimals: 61 } })?.pawn.decimals).toBe(DEFAULT_PAWN_SETTINGS.decimals);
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

  describe("compared", () => {
    it("should be the same with the same options, whatever holds them", () => {
      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, DEFAULT_EXPORT_SETTINGS, DOCUMENT)).toBe(true);
      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS } }, DOCUMENT)).toBe(true);
      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, decimals: 4 } }, DOCUMENT)).toBe(false);
      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, { ...DEFAULT_EXPORT_SETTINGS, picture: { scale: null, background: false } }, DOCUMENT)).toBe(false);
    });

    it("should go by what was read of the TextDraws the document has, and of no other", () => {
      const textdraw = { setters: [], arguments: {} };

      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, { ...DEFAULT_EXPORT_SETTINGS, read: { gone: textdraw } }, DOCUMENT)).toBe(true);
      expect(isSameExportSettings(DEFAULT_EXPORT_SETTINGS, { ...DEFAULT_EXPORT_SETTINGS, read: { a: textdraw } }, DOCUMENT)).toBe(false);
    });

    it("should be as every new project is until something is asked for or read", () => {
      expect(isDefaultExportSettings({ ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS } })).toBe(true);
      expect(isDefaultExportSettings({ ...DEFAULT_EXPORT_SETTINGS, picture: { scale: 1, background: true } })).toBe(false);
      expect(isDefaultExportSettings({ ...DEFAULT_EXPORT_SETTINGS, read: { a: { setters: [], arguments: {} } } })).toBe(false);
    });
  });
});
