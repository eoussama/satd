import type { TRun } from "../../src/types/glyph-run.type.ts";

import { EFontSheet, getGlyphQuad } from "@satd/fonts";
import { describe, expect, it } from "vitest";

import { GLYPH_RUN } from "../../src/consts/display.const.ts";
import { ECommandKind } from "../../src/enums/command-kind.enum.ts";
import { countCommands, createDisplayList, getRuns } from "../../src/helpers/run.helper.ts";



const BOX: TRun = { kind: ECommandKind.RECTANGLE, textdrawId: "box", rectangle: { left: 0, top: 0, right: 10, bottom: 10 }, color: 0x112233FF };

/**
 * @description
 * The second and the third of the four glyphs some text has
 */
const RUN: TRun = {
  kind: GLYPH_RUN,
  textdrawId: "text",
  sheet: EFontSheet.FONT2,
  first: 1,
  count: 2,
  places: Float32Array.from({ length: 16 }, (_, index) => index),
  textures: [40, 41, 42, 43].map(getGlyphQuad),
  colors: [1, 2, 3, 4],
};

describe("createDisplayList", () => {
  it("should have a command for each glyph of a run, in place of the run", () => {
    const list = createDisplayList([BOX, RUN], [], []);

    expect(list.commands).toEqual([
      BOX,
      { kind: ECommandKind.GLYPH, textdrawId: "text", rectangle: { left: 4, top: 5, right: 6, bottom: 7 }, sheet: EFontSheet.FONT2, texture: getGlyphQuad(41), color: 2 },
      { kind: ECommandKind.GLYPH, textdrawId: "text", rectangle: { left: 8, top: 9, right: 10, bottom: 11 }, sheet: EFontSheet.FONT2, texture: getGlyphQuad(42), color: 3 },
    ]);
  });

  it("should make its commands once", () => {
    const list = createDisplayList([RUN], [], []);

    expect(list.commands).toBe(list.commands);
  });

  it("should be plain data to whoever reads it or copies it", () => {
    const flushes = [{ cause: 0, start: 1, end: 3 }] as const;
    const list = createDisplayList([BOX, RUN], flushes, [{ id: "text", clickArea: null, slotless: false }]);

    expect(structuredClone(list)).toEqual({ commands: list.commands, flushes, textdraws: [{ id: "text", clickArea: null, slotless: false }] });
  });
});

describe("getRuns", () => {
  it("should be what the list was put together from", () => {
    const runs = [BOX, RUN];

    expect(getRuns(createDisplayList(runs, [], []))).toBe(runs);
  });

  it("should be the commands of a list that was put together by hand", () => {
    const list = { commands: [BOX], flushes: [], textdraws: [] };

    expect(getRuns(list)).toBe(list.commands);
  });
});

describe("countCommands", () => {
  it("should be the glyphs of a run, and one for a command", () => {
    expect(countCommands(RUN)).toBe(2);
    expect(countCommands(BOX)).toBe(1);
  });
});
