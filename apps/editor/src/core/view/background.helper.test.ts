import { describe, expect, it } from "vitest";

import { EBackground } from "../enums/background.enum.ts";
import { getScreenColor, isSameBackground, readBackground } from "./background.helper.ts";



describe("what the game's screen shows behind the TextDraws", () => {
  describe("read from what is not trusted", () => {
    it("should be what it says, with the name of a picture, whether this version has it or not", () => {
      expect(Object.values(EBackground).map(kind => readBackground({ kind, color: 0xFF, else: 1 }))).toEqual(Object.values(EBackground).map(kind => ({ kind, color: 0xFF })));
      expect(readBackground({ kind: "picture", color: 0xFF, scene: "liberty-city" })).toEqual({ kind: "picture", color: 0xFF, scene: "liberty-city" });
      expect(readBackground({ kind: "picture", color: 0xFF, scene: "" })).toStrictEqual({ kind: "picture", color: 0xFF });
      expect(readBackground({ kind: "picture", color: 0xFF, scene: "x".repeat(65) })).toStrictEqual({ kind: "picture", color: 0xFF });
    });

    it("should be nothing for anything else", () => {
      expect([null, "black", [], {}, { kind: "black" }, { kind: "video", color: 1 }, { kind: "black", color: -1 }, { kind: "black", color: 1.5 }, { kind: "black", color: 2 ** 32 }, { kind: "black", color: "1" }].map(readBackground)).toEqual(Array.from({ length: 10 }, () => null));
    });
  });

  describe("isSameBackground", () => {
    it("should tell backgrounds that show the same thing and keep the same color", () => {
      const background = { kind: EBackground.COLOR, color: 0x112233FF };

      expect(isSameBackground(background, background)).toBe(true);
      expect(isSameBackground(background, { ...background })).toBe(true);
    });

    it("should tell apart backgrounds that differ in what they show or in the color they keep", () => {
      const background = { kind: EBackground.COLOR, color: 0x112233FF };

      expect(isSameBackground(background, { ...background, kind: EBackground.BLACK })).toBe(false);
      expect(isSameBackground(background, { ...background, color: 0x112234FF })).toBe(false);
    });
  });

  describe("the color the screen starts from", () => {
    it("should be solid white for white, whatever color is kept", () => {
      expect(getScreenColor({ kind: EBackground.WHITE, color: 0x736FEEFF })).toBe(0xFFFFFFFF);
    });

    it("should be solid black for black, whatever color is kept", () => {
      expect(getScreenColor({ kind: EBackground.BLACK, color: 0x736FEEFF })).toBe(0x000000FF);
    });

    it("should be the color, solid whatever its alpha", () => {
      expect(getScreenColor({ kind: EBackground.COLOR, color: 0x736FEEFF })).toBe(0x736FEEFF);
      expect(getScreenColor({ kind: EBackground.COLOR, color: 0x736FEE40 })).toBe(0x736FEEFF);
      expect(getScreenColor({ kind: EBackground.COLOR, color: 0xFFFFFF00 })).toBe(0xFFFFFFFF);
    });

    it("should be nothing for a checkerboard and for a picture, which are drawn under the screen", () => {
      expect(getScreenColor({ kind: EBackground.CHECKERBOARD, color: 0x736FEEFF })).toBe(0);
      expect(getScreenColor({ kind: EBackground.PICTURE, color: 0x736FEEFF })).toBe(0);
    });
  });
});
