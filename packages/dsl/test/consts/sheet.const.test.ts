import { describe, expect, it } from "vitest";

import { ID_SEPARATOR, MAX_SHEET_DEPTH, MAX_SUGGESTION_DISTANCE, MAX_SUGGESTION_SEARCHES, SHEET_EXTENSION, SHEET_INDENT } from "../../src/consts/sheet.const.ts";



describe("the sheet constants", () => {
  it("should end the name of a sheet's file in .tds", () => {
    expect(SHEET_EXTENSION).toBe(".tds");
  });

  it("should let groups and parentheses go 32 deep", () => {
    expect(MAX_SHEET_DEPTH).toBe(32);
  });

  it("should indent by two spaces", () => {
    expect(SHEET_INDENT).toBe("  ");
  });

  it("should take a name for one that is two letters away at most", () => {
    expect(MAX_SUGGESTION_DISTANCE).toBe(2);
  });

  it("should look for the name that was meant for a hundred variables that nothing defines", () => {
    expect(MAX_SUGGESTION_SEARCHES).toBe(100);
  });

  it("should part a name from its number with a hash", () => {
    expect(ID_SEPARATOR).toBe("#");
  });
});
