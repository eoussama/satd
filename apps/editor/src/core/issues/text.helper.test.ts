import type { ITextDraw } from "@satd/model";

import { createTextDraw, EAlignment, EFont, ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ETextIssue } from "../enums/text-issue.enum.ts";
import { findTextIssues } from "./text.helper.ts";



/**
 * @description
 * Read what is said of a TextDraw with a text
 *
 * @param text - The text
 * @param init - What else the TextDraw has
 * @returns What is said, each with its code
 */
function say(text: string, init: Partial<ITextDraw> = {}): Array<readonly [code: string, severity: number | null, message: string]> {
  return findTextIssues([createTextDraw({ id: "a", name: "a", text, ...init })]).map(({ code, message, severity }) => [code, severity, message]);
}

describe("what is said of a text", () => {
  it("should be a note where it ends in a space, for a script that sets it itself", () => {
    expect(say("Hello ")).toEqual([[ETextIssue.SPACE_AT_END, null, "The space at its end is left out. A script that sets this text has to do so too, or its last line is not drawn."]]);
    expect(say("Hello   ")).toEqual([[ETextIssue.SPACE_AT_END, null, "The spaces at its end are left out. A script that sets this text has to do so too, or its last line is not drawn."]]);
    expect(say("LD_SPAC:white ", { font: EFont.SPRITE })[0]?.[2]).toContain("or its texture is not found.");
  });

  it("should be a note where there is nothing in it, which is written as a blank line", () => {
    for (const text of ["", " ", "   "]) {
      expect(say(text)).toEqual([[ETextIssue.NOTHING_IN_IT, null, "There is nothing in its text. It is written as _, a blank line: an empty text shows nothing, not even a box."]]);
    }
  });

  it("should not say that a text is empty which has only characters the game does not", () => {
    expect(say("\u041F\u0440\u0438").map(([code, , message]) => [code, message])).toEqual([
      [ETextIssue.UNKNOWN_CHARACTER, "The game has no \u041F, \u0440 and \u0438, which are left out. There is nothing like that in its fonts."],
      [ETextIssue.NOTHING_IN_IT, "There is nothing left of its text. It is written as _, a blank line: an empty text shows nothing, not even a box."],
    ]);
  });

  it("should be nothing for a text that is written as it was typed, and for a model preview, which shows none", () => {
    for (const text of ["Hello", " Hello", "Hello ~n~", "Hello ~w~", "_"]) {
      expect(say(text), text).toEqual([]);
    }

    expect(say("Hello ", { font: EFont.PREVIEW })).toEqual([]);
    expect(say("", { font: EFont.PREVIEW })).toEqual([]);
    expect(say(" ", { font: EFont.SPRITE })).toEqual([]);
  });

  it("should be a note where a line of a right aligned or a centered text stands beside the others", () => {
    const right = { alignment: EAlignment.RIGHT };
    const center = { alignment: EAlignment.CENTER };
    const tooFar = "In the game a ~n~ right after a letter moves a right aligned line a space to the right. A space before it undoes that.";
    const moved = "The game counts the space at the end of a line, and sets the line further left for it. Without it all are in line.";
    const read = (text: string, init: Partial<ITextDraw>): Array<string> => say(text, init).filter(([code]) => code === ETextIssue.LINE_ASIDE).map(([, , message]) => message);

    expect(say("Hello~n~", right)).toEqual([[ETextIssue.LINE_ASIDE, null, tooFar]]);
    expect(read("Hello~w~~n~World", right)).toEqual([tooFar]);
    expect(read("Hello ~n~World ~w~", right)).toEqual([moved]);
    expect(read("Hello ~n~World", center)).toEqual([moved]);
    expect(read("~r~Hello ~w~", center)).toEqual([moved]);

    for (const [text, init] of [["Hello ~n~World ", right], ["Hello~n~World ", center], ["~n~~n~_~n~", right], ["Hello ~n~World ~w~", {}], ["Hello ~w~", { ...right, font: EFont.SPRITE }]] as const) {
      expect(read(text, init), text).toEqual([]);
    }
  });

  it("should be a warning where the game has none for a character, which names it and what would work", () => {
    expect(say("Da\u0161")).toEqual([[ETextIssue.UNKNOWN_CHARACTER, ESeverity.WARNING, "The game has no \u0161, which is left out. The nearest it has is s."]]);
    expect(say("a\u00A0b", { font: EFont.SPRITE })[0]?.[2]).toContain("(U+00A0)");
    expect(say("Da\u0161", { font: EFont.PREVIEW })).toEqual([]);
    expect(say("\u00C9t\u00E9")).toEqual([]);
  });

  it("should be told in the order of the document, each with its TextDraw, and the notes after what is wrong", () => {
    const textdraws = ["a ", "b", "", "\u2192"].map((text, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, text }));

    expect(findTextIssues(textdraws).map(issue => issue.textdrawId)).toEqual(["t3", "t0", "t2", "t3"]);
  });
});
