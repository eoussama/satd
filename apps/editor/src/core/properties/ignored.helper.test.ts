import type { TFont, TTextDrawInit } from "@satd/model";

import type { TProperty } from "../enums/property.enum.ts";

import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EProperty } from "../enums/property.enum.ts";
import { getIgnoredReason, getSharedIgnoredReason, getVehicleColorsHint } from "./ignored.helper.ts";



const TEXT = createTextDraw({ id: "t", name: "T", text: "Score" });
const SPRITE = createTextDraw({ id: "s", name: "S", font: EFont.SPRITE, text: "hud:radardisc" });
const PREVIEW = createTextDraw({ id: "p", name: "P", font: EFont.PREVIEW });

/**
 * @description
 * List the properties the game ignores of a TextDraw
 *
 * @param init - What differs from a text TextDraw with the game's defaults
 * @returns The properties that have a reason to be ignored
 */
function ignored(init: Partial<TTextDrawInit>): Array<TProperty> {
  const textdraw = createTextDraw({ id: "a", name: "A", text: "Score", ...init });

  return Object.values(EProperty).filter(property => getIgnoredReason(property, textdraw) !== null);
}

describe("what the game ignores of a TextDraw", () => {
  describe("of text", () => {
    it("should be what only a model preview reads, and the color of a box that is off", () => {
      expect(ignored({})).toEqual([EProperty.BOX_COLOR, EProperty.PREVIEW, EProperty.VEHICLE_COLORS]);
    });

    it("should read the box color once the box is on", () => {
      expect(ignored({ useBox: true })).toEqual([EProperty.PREVIEW, EProperty.VEHICLE_COLORS]);
      expect(getIgnoredReason(EProperty.BOX_COLOR, TEXT)).toBe("The box is off.");
    });

    it("should ignore the shadow once there is an outline, which replaces it", () => {
      const outlined = createTextDraw({ id: "a", name: "A", outline: 1, shadow: 2 });

      expect(getIgnoredReason(EProperty.SHADOW, outlined)).toBe("The outline replaces the shadow.");
      expect(getIgnoredReason(EProperty.OUTLINE, outlined)).toBeNull();
      expect(getIgnoredReason(EProperty.SHADOW, TEXT)).toBeNull();
    });

    it("should ignore the background color while there is neither an outline nor a shadow to color", () => {
      const plain = createTextDraw({ id: "a", name: "A", outline: 0, shadow: 0 });

      expect(getIgnoredReason(EProperty.BACKGROUND_COLOR, plain)).toBe("It colors the outline or the shadow, and there is neither.");
      expect(getIgnoredReason(EProperty.BACKGROUND_COLOR, { ...plain, shadow: -1 })).toBeNull();
      expect(getIgnoredReason(EProperty.BACKGROUND_COLOR, { ...plain, outline: 1 })).toBeNull();
    });

    it("should say that only a model preview reads a model and vehicle colors", () => {
      expect(getIgnoredReason(EProperty.PREVIEW, TEXT)).toBe("Only a model preview reads it.");
      expect(getIgnoredReason(EProperty.VEHICLE_COLORS, TEXT)).toBe("Only a model preview reads it.");
    });
  });

  describe("of a sprite", () => {
    it("should be every property of letters, the background color and what only a model preview reads", () => {
      expect(ignored({ font: EFont.SPRITE })).toEqual([
        EProperty.LETTER_SIZE,
        EProperty.ALIGNMENT,
        EProperty.USE_BOX,
        EProperty.BOX_COLOR,
        EProperty.OUTLINE,
        EProperty.SHADOW,
        EProperty.BACKGROUND_COLOR,
        EProperty.PROPORTIONAL,
        EProperty.PREVIEW,
        EProperty.VEHICLE_COLORS,
      ]);
    });

    it("should read its text, which names its texture, and its position, text size, color and selectable", () => {
      for (const property of [EProperty.TEXT, EProperty.POSITION, EProperty.TEXT_SIZE, EProperty.COLOR, EProperty.SELECTABLE]) {
        expect(getIgnoredReason(property, SPRITE)).toBeNull();
      }
    });

    it("should say what a sprite does not read", () => {
      expect(getIgnoredReason(EProperty.LETTER_SIZE, SPRITE)).toBe("A sprite does not read the letter size.");
      expect(getIgnoredReason(EProperty.BACKGROUND_COLOR, SPRITE)).toBe("A sprite does not read the background color.");
      expect(getIgnoredReason(EProperty.PREVIEW, SPRITE)).toBe("Only a model preview reads it.");
    });
  });

  describe("of a model preview", () => {
    it("should be its text, every property of letters, and vehicle colors while its model is no vehicle", () => {
      expect(ignored({ font: EFont.PREVIEW })).toEqual([
        EProperty.TEXT,
        EProperty.LETTER_SIZE,
        EProperty.ALIGNMENT,
        EProperty.USE_BOX,
        EProperty.BOX_COLOR,
        EProperty.OUTLINE,
        EProperty.SHADOW,
        EProperty.PROPORTIONAL,
        EProperty.VEHICLE_COLORS,
      ]);
    });

    it("should read the background color, which the model is drawn on, and its model", () => {
      expect(getIgnoredReason(EProperty.BACKGROUND_COLOR, PREVIEW)).toBeNull();
      expect(getIgnoredReason(EProperty.PREVIEW, PREVIEW)).toBeNull();
    });

    it("should say what a model preview does not read", () => {
      expect(getIgnoredReason(EProperty.TEXT, PREVIEW)).toBe("A model preview does not read the text.");
      expect(getIgnoredReason(EProperty.PROPORTIONAL, PREVIEW)).toBe("A model preview does not read the proportional setting.");
    });

    it("should read the vehicle colors of a vehicle, and of nothing else", () => {
      const vehicle = (model: number, vehicleColors: readonly [number, number]) => createTextDraw({ id: "a", name: "A", font: EFont.PREVIEW, preview: { model, vehicleColors } });

      expect(getIgnoredReason(EProperty.VEHICLE_COLORS, vehicle(411, [3, 6]))).toBeNull();
      expect(getIgnoredReason(EProperty.VEHICLE_COLORS, vehicle(400, [0, 0]))).toBeNull();
      expect(getIgnoredReason(EProperty.VEHICLE_COLORS, vehicle(611, [1, 1]))).toBeNull();
      expect(getIgnoredReason(EProperty.VEHICLE_COLORS, vehicle(411, [3, -1]))).toBeNull();
      expect(getIgnoredReason(EProperty.VEHICLE_COLORS, vehicle(411, [-1, -1]))).toBeNull();
      expect(getIgnoredReason(EProperty.VEHICLE_COLORS, vehicle(399, [3, 6]))).toBe("The model is not a vehicle.");
      expect(getIgnoredReason(EProperty.VEHICLE_COLORS, vehicle(612, [3, 6]))).toBe("The model is not a vehicle.");
    });

    it("should say what the colors of a vehicle wait for until both are set, and nothing of any other model or kind", () => {
      const colors = (font: TFont, model: number, vehicleColors: readonly [number, number]) => createTextDraw({ id: "a", name: "A", font, preview: { model, vehicleColors } });
      const hint = "The game paints a vehicle only when both colors are set, and -1 is not set.";

      expect(getVehicleColorsHint([colors(EFont.PREVIEW, 411, [-1, -1])])).toBe(hint);
      expect(getVehicleColorsHint([colors(EFont.PREVIEW, 411, [3, -1])])).toBe(hint);
      expect(getVehicleColorsHint([colors(EFont.PREVIEW, 411, [3, 6]), colors(EFont.PREVIEW, 400, [-1, 6])])).toBe(hint);
      expect(getVehicleColorsHint([colors(EFont.PREVIEW, 411, [3, 6])])).toBeUndefined();
      expect(getVehicleColorsHint([colors(EFont.PREVIEW, 0, [-1, -1])])).toBeUndefined();
      expect(getVehicleColorsHint([colors(EFont.SPRITE, 411, [-1, -1])])).toBeUndefined();
      expect(getVehicleColorsHint([])).toBeUndefined();
    });
  });

  describe("of several TextDraws", () => {
    it("should be nothing as soon as one of them reads the property", () => {
      expect(getSharedIgnoredReason(EProperty.LETTER_SIZE, [SPRITE, TEXT])).toBeNull();
      expect(getSharedIgnoredReason(EProperty.PREVIEW, [TEXT, PREVIEW])).toBeNull();
    });

    it("should be the reason they share when none reads it", () => {
      expect(getSharedIgnoredReason(EProperty.LETTER_SIZE, [SPRITE, SPRITE])).toBe("A sprite does not read the letter size.");
      expect(getSharedIgnoredReason(EProperty.PREVIEW, [TEXT, SPRITE])).toBe("Only a model preview reads it.");
    });

    it("should say that none reads it when they have other reasons not to", () => {
      expect(getSharedIgnoredReason(EProperty.LETTER_SIZE, [SPRITE, PREVIEW])).toBe("None of the selected TextDraws reads it.");
    });

    it("should be the reason of one TextDraw for one TextDraw, and nothing for none", () => {
      expect(getSharedIgnoredReason(EProperty.BOX_COLOR, [TEXT])).toBe("The box is off.");
      expect(getSharedIgnoredReason(EProperty.BOX_COLOR, [])).toBeNull();
    });
  });
});
