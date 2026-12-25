import { ESheetTokenKind, tokenizeSheet } from "@satd/dsl";
import { describe, expect, it } from "vitest";

import { applyChange, createDraw, drawChange, WRITTEN_SHEET } from "../../test/sheet.ts";
import { ECodeTone } from "../enums/code-tone.enum.ts";
import { findLongComments, highlightSheet } from "./highlight.helper.ts";



/**
 * @description
 * Tell what each piece of a text is as far as its color goes
 *
 * @param source - The text
 * @returns Each piece that has a color, with what it is
 */
function tell(source: string): Array<ReadonlyArray<string>> {
  return highlightSheet(source, 0, source.length, findLongComments(source)).spans.map(({ start, end, tone }) => [source.slice(start, end), tone]);
}

describe("the colors of the text", () => {
  it("should tell names, properties, words, numbers, colors and comments apart", () => {
    expect(tell("@group panel { // note\n  \"my row\" {\n    alignment: center; color: $gold;\n    position: 8 -4; box-color: #FFF;\n  }\n}")).toEqual([
      ["@group", ECodeTone.KEYWORD],
      ["panel", ECodeTone.TAG],
      ["// note", ECodeTone.COMMENT],
      ["\"my row\"", ECodeTone.TAG],
      ["alignment", ECodeTone.FUNCTION],
      ["center", ECodeTone.CONSTANT],
      ["color", ECodeTone.FUNCTION],
      ["$gold", ECodeTone.KEYWORD],
      ["position", ECodeTone.FUNCTION],
      ["8", ECodeTone.NUMBER],
      ["4", ECodeTone.NUMBER],
      ["box-color", ECodeTone.FUNCTION],
      ["#FFF", ECodeTone.NUMBER],
    ]);
  });

  it("should leave what is no piece of a sheet without one", () => {
    expect(tell("a { x: 'y'; }")).toEqual([["a", ECodeTone.TAG], ["x", ECodeTone.FUNCTION]]);
  });

  it("should tell the colors that are written, by their digits and by their names where a color goes", () => {
    const source = "$gold: gold;\nred { color: red; box-color: #00000080; text: \"red\"; alignment: red; }";
    const { colors } = highlightSheet(source, 0, source.length, []);

    expect(colors.map(({ start, end, color }) => [source.slice(start, end), color])).toEqual([["gold", 0xFFD700FF], ["red", 0xFF0000FF], ["#00000080", 0x00000080]]);
  });

  it("should color any lines as they are colored in the whole text, in the middle of a comment too", () => {
    const comments = findLongComments(WRITTEN_SHEET);
    const { spans } = highlightSheet(WRITTEN_SHEET, 0, WRITTEN_SHEET.length, comments);
    const start = WRITTEN_SHEET.indexOf("   It ticks");
    const end = WRITTEN_SHEET.indexOf("\n", WRITTEN_SHEET.indexOf("577"));

    expect(comments).toHaveLength(1);
    expect(highlightSheet(WRITTEN_SHEET, start, end, comments).spans).toEqual(spans.filter(span => span.end > start && span.start < end));
    expect(highlightSheet(WRITTEN_SHEET, 0, start - 1, comments).spans).toEqual(spans.filter(span => span.start < start));
  });

  it("should find the comments the package finds, whatever is typed", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const draw = createDraw(seed);
      const source = Array.from({ length: 1 + draw.below(6) }).reduce((text: string) => applyChange(text, drawChange(draw, text)), WRITTEN_SHEET);
      const expected = tokenizeSheet(source).tokens.filter(token => token.kind === ESheetTokenKind.COMMENT && source.slice(token.start, token.end).includes("\n")).map(({ start, end }) => ({ start, end }));

      expect(findLongComments(source), `seed ${seed}`).toEqual(expected);
    }
  });
});
