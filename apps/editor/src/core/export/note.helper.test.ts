import { createTextDraw, ESeverity } from "@satd/model";
import { createPawnIssue, EFloatStyle, EPawnIssueCode } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { describeScript, isSameNotes, toNotes } from "./note.helper.ts";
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

describe("what is said of a script in a few words", () => {
  const many = Array.from({ length: 12 }, (_, index) => createTextDraw({ id: `${index}`, name: `td${index}` }));
  const quiet = { ...createPawnIssue(EPawnIssueCode.ADDED_TEXTDRAW, ""), severity: null };
  const full = createPawnIssue(EPawnIssueCode.ARRAY_FULL, "");
  const lost = createPawnIssue(EPawnIssueCode.INEXACT_FLOAT, "");

  it("should be how much could not be written", () => {
    expect(describeScript({ textdraws: many, issues: [], added: null, renamed: 0 })).toBe("Everything is written as it is");
    expect(describeScript({ textdraws: many, issues: [lost], added: null, renamed: 0 })).toBe("1 could not be written as it is");
    expect(describeScript({ textdraws: many, issues: [lost, lost], added: null, renamed: 0 })).toBe("2 could not be written as they are");
    expect(describeScript({ textdraws: [], issues: [], added: null, renamed: 0 })).toBe("Nothing to write");
    expect(describeScript(null)).toBe("Everything is written as it is");
  });

  it("should be how many have the names of the script, how many were added, and what is wrong", () => {
    expect(describeScript({ textdraws: many, issues: [], added: 0, renamed: 0 })).toBe("All 12 are named as in the script");
    expect(describeScript({ textdraws: many.slice(0, 1), issues: [], added: 0, renamed: 0 })).toBe("It is named as in the script");
    expect(describeScript({ textdraws: many, issues: [quiet, full], added: 2, renamed: 0 })).toBe("10 named as in the script, 2 added");
    expect(describeScript({ textdraws: many, issues: [quiet, lost], added: 1, renamed: 0 })).toBe("11 named as in the script, 1 added, 1 problem");
    expect(describeScript({ textdraws: many, issues: [lost, { ...lost, severity: ESeverity.ERROR }], added: 0, renamed: 0 })).toBe("All 12 are named as in the script, 2 problems");
    expect(describeScript({ textdraws: many.slice(0, 2), issues: [quiet, quiet], added: 2, renamed: 0 })).toBe("2 added to the script");
    expect(describeScript({ textdraws: many, issues: [quiet, quiet], added: 0, renamed: 2 })).toBe("10 named as in the script, 2 named otherwise");
    expect(describeScript({ textdraws: many, issues: [quiet, quiet, lost], added: 11, renamed: 1 })).toBe("11 added, 1 named otherwise, 1 problem");
  });
});
