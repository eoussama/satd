import { ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { getNoteHeight, mergeMarks } from "./note.helper.ts";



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

  it("should be the quiet one only where nothing else is said of it", () => {
    const quiet = { line: 2, severity: null, title: "Added" };

    expect(mergeMarks([quiet, { ...quiet, title: "Moved" }])).toEqual([{ line: 2, severity: null, title: "Added\nMoved" }]);
    expect(mergeMarks([quiet, { ...quiet, severity: ESeverity.WARNING }])[0]?.severity).toBe(ESeverity.WARNING);
    expect(mergeMarks([{ ...quiet, severity: ESeverity.WARNING }, quiet])[0]?.severity).toBe(ESeverity.WARNING);
  });
});
