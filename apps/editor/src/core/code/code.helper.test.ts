import { describe, expect, it } from "vitest";

import { CODE_BLOCK_LINES } from "../consts/code.const.ts";
import { ECodeTone } from "../enums/code-tone.enum.ts";
import { createCode, findLineStarts, formatLines, getLineAt, toLineRange, toPieces, toShownText } from "./code.helper.ts";



describe("the lines of code", () => {
  it("should start after each ending of a line, of any of the three kinds", () => {
    expect(findLineStarts("a\nbc\r\nd\re")).toEqual([0, 2, 6, 8]);
  });

  it("should have no line after an ending that ends the code, and one in code that holds nothing", () => {
    expect(findLineStarts("a\nb\n")).toEqual([0, 2]);
    expect(findLineStarts("a\n\n")).toEqual([0, 2]);
    expect(findLineStarts("")).toEqual([0]);
    expect(findLineStarts("\n")).toEqual([0]);
  });

  it("should be found by a place on them", () => {
    const starts = findLineStarts("ab\ncd\nef");

    expect([0, 1, 2, 3, 5, 6, 7, 99].map(offset => getLineAt(starts, offset))).toEqual([0, 0, 0, 1, 1, 2, 2, 2]);
    expect(getLineAt([0], 5)).toBe(0);
  });

  it("should be found for a stretch, the line it ends on included and not the next", () => {
    const starts = findLineStarts("ab\ncd\nef");

    expect(toLineRange(starts, { start: 1, end: 4 })).toEqual({ start: 0, end: 2 });
    expect(toLineRange(starts, { start: 3, end: 6 })).toEqual({ start: 1, end: 2 });
    expect(toLineRange(starts, { start: 3, end: 3 })).toEqual({ start: 1, end: 2 });
  });
});

describe("a count of lines", () => {
  it("should say one line and many lines", () => {
    expect([formatLines(1), formatLines(96)]).toEqual(["1 line", "96 lines"]);
  });
});

describe("code taken apart to be shown", () => {
  it("should be one block when it is short, whose pieces are the code when put together", () => {
    const code = createCode("new Text:a; // logo\na = f(1);\n");
    const [block] = code.blocks;

    expect(code.blocks).toHaveLength(1);
    expect(block).toMatchObject({ line: 0, count: 2, start: 0, end: code.source.length });
    expect(toPieces(code.source, block!)).toEqual([
      { text: "new", tone: ECodeTone.KEYWORD },
      { text: " ", tone: null },
      { text: "Text", tone: ECodeTone.TAG },
      { text: ":a; ", tone: null },
      { text: "// logo", tone: ECodeTone.COMMENT },
      { text: "\na = ", tone: null },
      { text: "f", tone: ECodeTone.FUNCTION },
      { text: "(", tone: null },
      { text: "1", tone: ECodeTone.NUMBER },
      { text: ");\n", tone: null },
    ]);
  });

  it("should be several blocks when it is long, that follow one another to the end", () => {
    const source = Array.from({ length: CODE_BLOCK_LINES * 2 + 3 }, (_, index) => `f(${index});\n`).join("");
    const { blocks } = createCode(source);

    expect(blocks.map(block => [block.line, block.count])).toEqual([[0, CODE_BLOCK_LINES], [CODE_BLOCK_LINES, CODE_BLOCK_LINES], [CODE_BLOCK_LINES * 2, 3]]);
    expect(blocks.flatMap(block => toPieces(source, block)).map(piece => piece.text).join("")).toBe(source);
    expect(blocks[1]?.spans[0]).toMatchObject({ start: blocks[1]?.start, tone: ECodeTone.FUNCTION });
    expect(blocks.every(block => block.spans.length === block.count * 2)).toBe(true);
  });

  it("should color a comment in each block it goes on in, and each block only as far as it goes", () => {
    const source = `a;\n/*${"\n".repeat(CODE_BLOCK_LINES * 2)}*/ f();`;
    const { blocks } = createCode(source);
    const pieces = blocks.map(block => toPieces(source, block));

    expect(pieces).toHaveLength(3);
    expect(pieces[0]?.[0]).toEqual({ text: "a;\n", tone: null });
    expect(pieces[1]).toEqual([{ text: "\n".repeat(CODE_BLOCK_LINES), tone: ECodeTone.COMMENT }]);
    expect(pieces[2]?.at(-2)).toEqual({ text: "f", tone: ECodeTone.FUNCTION });
    expect(pieces.flat().map(piece => piece.text).join("")).toBe(source);
  });

  it("should show a line feed at the end of each line, whatever the code has there", () => {
    const { source, blocks } = createCode("a;\r\nb;\rc;\n");

    expect(toPieces(source, blocks[0]!).map(piece => piece.text).join("")).toBe("a;\nb;\nc;\n");
    expect(toShownText(source, 4, 7)).toBe("b;\n");
  });

  it("should be one empty line when there is no code", () => {
    const { starts, blocks } = createCode("");

    expect(starts).toEqual([0]);
    expect(blocks).toEqual([{ line: 0, count: 1, start: 0, end: 0, spans: [] }]);
    expect(toPieces("", blocks[0]!)).toEqual([]);
  });
});
