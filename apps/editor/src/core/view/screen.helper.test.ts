import { describe, expect, it } from "vitest";

import { DEFAULT_SCREEN, SCREEN_GROUPS, SCREEN_MAX, SCREEN_MIN } from "../consts/screen.const.ts";
import { clampScreen, formatScreen, getScreenShape, isSameSize, labelScreen } from "./screen.helper.ts";



describe("the screen helpers", () => {
  describe("clampScreen", () => {
    it("should leave a size a screen can have as it is", () => {
      expect(clampScreen({ width: 1920, height: 1080 })).toEqual({ width: 1920, height: 1080 });
    });

    it("should round a size to whole pixels", () => {
      expect(clampScreen({ width: 1365.6, height: 767.4 })).toEqual({ width: 1366, height: 767 });
    });

    it("should stop each axis at its limits", () => {
      expect(clampScreen({ width: 1, height: 100000 })).toEqual({ width: SCREEN_MIN.width, height: SCREEN_MAX.height });
      expect(clampScreen({ width: 100000, height: -5 })).toEqual({ width: SCREEN_MAX.width, height: SCREEN_MIN.height });
    });

    it("should take the least for what is not a number, and the most for what has no end", () => {
      expect(clampScreen({ width: Number.NaN, height: Number.POSITIVE_INFINITY })).toEqual({ width: SCREEN_MIN.width, height: SCREEN_MAX.height });
    });
  });

  describe("isSameSize", () => {
    it("should tell sizes that are as wide and as tall as each other", () => {
      expect(isSameSize({ width: 640, height: 480 }, { width: 640, height: 480 })).toBe(true);
    });

    it("should tell apart sizes that differ on either axis", () => {
      expect(isSameSize({ width: 640, height: 480 }, { width: 641, height: 480 })).toBe(false);
      expect(isSameSize({ width: 640, height: 480 }, { width: 640, height: 448 })).toBe(false);
    });
  });

  describe("formatScreen", () => {
    it("should write the width and the height around a multiplication sign", () => {
      expect(formatScreen({ width: 1920, height: 1080 })).toBe("1920 × 1080");
    });
  });

  describe("getScreenShape", () => {
    it("should call every screen the editor offers by the shape of its group", () => {
      for (const group of SCREEN_GROUPS) {
        for (const screen of group.screens) {
          expect(getScreenShape(screen), formatScreen(screen)).toBe(group.shape);
        }
      }
    });

    it("should call the canvas of the game by its own shape, the one at which a unit is square", () => {
      expect(getScreenShape({ width: 640, height: 448 })).toBe("10:7");
    });

    it("should call a screen that is a hair off a named shape by its name", () => {
      expect(getScreenShape({ width: 1366, height: 768 })).toBe("16:9");
      expect(getScreenShape({ width: 3440, height: 1440 })).toBe("21:9");
      expect(getScreenShape({ width: 5120, height: 1440 })).toBe("32:9");
    });

    it("should write any other shape in the smallest whole numbers", () => {
      expect(getScreenShape({ width: 2100, height: 900 })).toBe("7:3");
      expect(getScreenShape({ width: 1000, height: 1000 })).toBe("1:1");
      expect(getScreenShape({ width: 1080, height: 1920 })).toBe("9:16");
    });

    it("should write a shape whose numbers are too large as a width to a height of 1", () => {
      expect(getScreenShape({ width: 1998, height: 1081 })).toBe("1.85:1");
      expect(getScreenShape({ width: 2000, height: 1080 })).toBe("1.85:1");
      expect(getScreenShape({ width: 1000, height: 1100 })).toBe("10:11");
    });
  });

  describe("labelScreen", () => {
    it("should say how large a screen is and what shape it has", () => {
      expect(labelScreen({ width: 640, height: 480 })).toBe("640 × 480 · 4:3");
    });
  });

  describe("the screens offered", () => {
    it("should hold the default screen", () => {
      expect(SCREEN_GROUPS.flatMap(group => group.screens)).toContainEqual(DEFAULT_SCREEN);
    });

    it("should cover 4:3, 16:10, 16:9 and 21:9", () => {
      expect(SCREEN_GROUPS.map(group => group.shape)).toEqual(["4:3", "16:10", "16:9", "21:9"]);
    });

    it("should offer nothing a screen cannot be, and nothing twice", () => {
      const screens = SCREEN_GROUPS.flatMap(group => group.screens);

      expect(screens.map(clampScreen)).toEqual(screens);
      expect(new Set(screens.map(formatScreen)).size).toBe(screens.length);
    });
  });
});
