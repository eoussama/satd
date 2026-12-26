import { createTextDraw } from "@satd/model";
import { EFloatStyle } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { isSameNotes, toNotes } from "./note.helper.ts";
import { writeScript } from "./script.helper.ts";



const TEXTDRAWS = [createTextDraw({ id: "score", name: "Score", letterSize: { x: 0.29, y: 1 } })];

describe("what could not be written", () => {
  const { issues } = writeScript(TEXTDRAWS, { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, floatStyle: EFloatStyle.CLASSIC } });

  it("should be told under the name of its TextDraw, and under the one of the document when it is of none", () => {
    expect(toNotes(issues, TEXTDRAWS, "Hud")).toEqual([{ id: "score", name: "Score", severity: issues[0]?.severity, message: issues[0]?.message }]);
    expect(toNotes([{ ...issues[0]!, textdrawId: null }], TEXTDRAWS, "Hud")).toMatchObject([{ id: null, name: "Hud" }]);
    expect(toNotes([], TEXTDRAWS, "Hud")).toEqual([]);
  });

  it("should be the same as long as nobody could tell it from what was told before", () => {
    const notes = toNotes(issues, TEXTDRAWS, "Hud");

    expect(isSameNotes(notes, toNotes(issues, TEXTDRAWS, "Bank"))).toBe(true);
    expect(isSameNotes(notes, [])).toBe(false);
    expect(isSameNotes(notes, [{ ...notes[0]!, message: "Something else" }])).toBe(false);
  });
});
