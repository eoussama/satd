import { describe, expect, it } from "vitest";

import { createPieceValues, DOT_STOPS, EPieceKind, EPieceSetting, findPieceSetting, isPieceValue, PIECE_SETTINGS, withNamedSetting } from "../../src/index.ts";
import { toButton } from "../fixtures/piece.fixture.ts";



describe("what can be set on what is ready-made", () => {
  it("should start as something that can be set, whatever it is", () => {
    for (const settings of Object.values(PIECE_SETTINGS)) {
      expect(settings.every(setting => isPieceValue(setting, setting.initial))).toBe(true);
      expect(new Set(settings.map(({ key }) => key)).size).toBe(settings.length);
    }

    expect(Object.keys(PIECE_SETTINGS)).toEqual(Object.values(EPieceKind));
  });

  it("should be found by its kind and its name", () => {
    expect(findPieceSetting(EPieceKind.PANEL, EPieceSetting.CORNER)).toMatchObject({ kind: "number", least: 0, most: 224, step: 1 });
    expect(findPieceSetting(EPieceKind.FRAME, EPieceSetting.CORNER)).toBeNull();
  });

  it.each([
    [EPieceKind.PANEL, EPieceSetting.COLOR, [0, 0xFFFFFFFF], [-1, 0x100000000, 1.5, "red", null, Number.NaN]],
    [EPieceKind.PANEL, EPieceSetting.CORNER, [0, 6.5, 224], [-0.1, 225, "8", undefined, Infinity]],
    [EPieceKind.GRADIENT, EPieceSetting.STEPS, [2, 32], [1, 33, 2.5]],
    [EPieceKind.GRADIENT, EPieceSetting.DIRECTION, ["across", "down"], ["up", 0]],
    [EPieceKind.RADIAL, EPieceSetting.DOTS, DOT_STOPS, [10, "8", "smoother"]],
    [EPieceKind.BUTTON, EPieceSetting.TEXT, ["", "Buy"], [1, null]],
  ] as const)("should take what is right for a %s and its %s, and nothing else", (kind, key, right, wrong) => {
    const setting = findPieceSetting(kind, key)!;

    expect(right.filter(value => !isPieceValue(setting, value))).toEqual([]);
    expect(wrong.filter(value => isPieceValue(setting, value))).toEqual([]);
  });

  it("should have a value each, as it is given or as it starts, and none that the kind has no use for", () => {
    expect(createPieceValues(EPieceKind.PANEL)).toEqual({ color: 0x1B2533FF, corner: 8 });
    expect(createPieceValues(EPieceKind.PANEL, { corner: 0, steps: 3 })).toEqual({ color: 0x1B2533FF, corner: 0 });
  });
});

describe("withNamedSetting", () => {
  const [gold, ink] = [{ palette: "shop", color: "gold" }, { palette: "shop", color: "ink", alpha: 9 }];

  it("should have a color follow one, beside those of its others and in the order of the settings, or nothing", () => {
    const button = toButton();
    const both = withNamedSetting(withNamedSetting(button, EPieceSetting.COLOR, gold), EPieceSetting.TEXT_COLOR, ink);

    expect(both).toEqual({ ...button, named: { "text-color": ink, "color": gold } });
    expect(Object.keys(both.named!)).toEqual(["text-color", "color"]);
    expect(withNamedSetting(both, EPieceSetting.COLOR, undefined).named).toEqual({ "text-color": ink });
    expect("named" in withNamedSetting(withNamedSetting(both, EPieceSetting.COLOR, undefined), EPieceSetting.TEXT_COLOR, undefined)).toBe(false);
  });

  it("should be the very same where it follows that already, and where there is no such setting", () => {
    const button = withNamedSetting(toButton(), EPieceSetting.COLOR, gold);

    expect(withNamedSetting(button, EPieceSetting.COLOR, { ...gold })).toBe(button);
    expect(withNamedSetting(button, EPieceSetting.TEXT_COLOR, undefined)).toBe(button);
    expect(withNamedSetting(button, EPieceSetting.FROM, gold)).toBe(button);
  });
});
