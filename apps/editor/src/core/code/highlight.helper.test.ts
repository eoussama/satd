import type { TCodeTone } from "../enums/code-tone.enum.ts";

import { createTextDraw, EFont, EScope } from "@satd/model";
import { exportPawn, tokenize } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { ECodeTone } from "../enums/code-tone.enum.ts";
import { highlightPawn } from "./highlight.helper.ts";



/**
 * @description
 * Color some code, and list what has a color
 *
 * @param source - The code
 * @returns Each stretch that has a color, as its text and what it is
 */
function highlight(source: string): Array<readonly [string, TCodeTone]> {
  return highlightPawn(tokenize(source)).map(({ start, end, tone }) => [source.slice(start, end), tone] as const);
}

describe("the colors of Pawn code", () => {
  it("should tell a declaration's word and its tag from the name of the variable, which has no color", () => {
    expect(highlight("new Text:gLogo;")).toEqual([["new", ECodeTone.KEYWORD], ["Text", ECodeTone.TAG]]);
    expect(highlight("new PlayerText:hud[MAX_PLAYERS][4];")).toEqual([
      ["new", ECodeTone.KEYWORD],
      ["PlayerText", ECodeTone.TAG],
      ["MAX_PLAYERS", ECodeTone.CONSTANT],
      ["4", ECodeTone.NUMBER],
    ]);
  });

  it("should tell a call, its numbers, its strings and its constants", () => {
    expect(highlight("TextDrawFont(gLogo, TEXT_DRAW_FONT_1); f(-1.5, 0xFF, \"a // b\", true, 'c');")).toEqual([
      ["TextDrawFont", ECodeTone.FUNCTION],
      ["TEXT_DRAW_FONT_1", ECodeTone.CONSTANT],
      ["f", ECodeTone.FUNCTION],
      ["1.5", ECodeTone.NUMBER],
      ["0xFF", ECodeTone.NUMBER],
      ["\"a // b\"", ECodeTone.STRING],
      ["true", ECodeTone.CONSTANT],
      ["'c'", ECodeTone.STRING],
    ]);
  });

  it("should tell comments of both kinds, before, between and after the code", () => {
    expect(highlight("// one\nx = /* two\nlines */ 3; // four")).toEqual([
      ["// one", ECodeTone.COMMENT],
      ["/* two\nlines */", ECodeTone.COMMENT],
      ["3", ECodeTone.NUMBER],
      ["// four", ECodeTone.COMMENT],
    ]);
  });

  it("should take a comment that is never closed to the end of the code", () => {
    expect(highlight("x; /* open\nnew y;")).toEqual([["/* open\nnew y;", ECodeTone.COMMENT]]);
    expect(highlight("//")).toEqual([["//", ECodeTone.COMMENT]]);
  });

  it("should tell a comment in the message of a warning, which is no code", () => {
    expect(highlight("#warning don't // yet\nx = 3;")).toEqual([
      ["#", ECodeTone.KEYWORD],
      ["warning", ECodeTone.KEYWORD],
      ["// yet", ECodeTone.COMMENT],
      ["3", ECodeTone.NUMBER],
    ]);
  });

  it("should tell a directive, and a name in capitals after it", () => {
    expect(highlight("#define HUD_X 320.0\n#include <a_samp>")).toEqual([
      ["#", ECodeTone.KEYWORD],
      ["define", ECodeTone.KEYWORD],
      ["HUD_X", ECodeTone.CONSTANT],
      ["320.0", ECodeTone.NUMBER],
      ["#", ECodeTone.KEYWORD],
      ["include", ECodeTone.KEYWORD],
    ]);
  });

  it("should take the label of a case and the way of a condition for no tag", () => {
    expect(highlight("case IDLE: x = a ? b:c;")).toEqual([["case", ECodeTone.KEYWORD], ["IDLE", ECodeTone.CONSTANT]]);
  });

  it("should give the stretches in order, none over another, for whatever the package writes", () => {
    const { code } = exportPawn([
      createTextDraw({ id: "a", name: "a", text: "say \\ \"hi\" // é", font: EFont.MENU }),
      createTextDraw({ id: "b", name: "b", scope: EScope.PLAYER }),
    ], { functions: true });
    const spans = highlightPawn(tokenize(code));

    expect(spans.length).toBeGreaterThan(10);
    expect(spans.every((span, index) => span.start < span.end && span.start >= (spans[index - 1]?.end ?? 0))).toBe(true);
    expect(spans.some(span => span.tone === ECodeTone.COMMENT)).toBe(false);
  });

  it("should give nothing for nothing", () => {
    expect(highlight("")).toEqual([]);
    expect(highlight("  \n")).toEqual([]);
  });
});
