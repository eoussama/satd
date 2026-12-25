import type { ICodeMark } from "../types/code.type.ts";

import { ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { CODE_BLOCK_LINES } from "../consts/code.const.ts";
import { getNoteHeight, groupMarks, mergeMarks } from "./note.helper.ts";



describe("the height of a note", () => {
  it("should have room for what the note is about and for the lines it is given", () => {
    expect(getNoteHeight(2) - getNoteHeight(1)).toBe(16);
    expect(getNoteHeight(1)).toBe(45);
  });
});

describe("the marks of a line", () => {
  it("should be one, as severe as the worst of them, that says what each says", () => {
    expect(mergeMarks([
      { line: 4, severity: ESeverity.WARNING, title: "Computed" },
      { line: 1, severity: ESeverity.WARNING, title: "In a loop" },
      { line: 4, severity: ESeverity.ERROR, title: "No such font" },
      { line: 4, severity: ESeverity.WARNING, title: "Too many" },
    ])).toEqual([
      { line: 4, severity: ESeverity.ERROR, title: "Computed\nNo such font\nToo many" },
      { line: 1, severity: ESeverity.WARNING, title: "In a loop" },
    ]);
    expect(mergeMarks([])).toEqual([]);
  });
});

describe("the marks of a block", () => {
  it("should be the ones of the lines it shows, under its first line", () => {
    const at = (line: number): ICodeMark => ({ line, severity: ESeverity.WARNING, title: `Line ${line}` });
    const last = CODE_BLOCK_LINES - 1;

    expect([...groupMarks([at(0), at(CODE_BLOCK_LINES), at(last), at(CODE_BLOCK_LINES * 3 + 5)])]).toEqual([
      [0, [at(0), at(last)]],
      [CODE_BLOCK_LINES, [at(CODE_BLOCK_LINES)]],
      [CODE_BLOCK_LINES * 3, [at(CODE_BLOCK_LINES * 3 + 5)]],
    ]);
    expect(groupMarks([]).size).toBe(0);
  });
});
