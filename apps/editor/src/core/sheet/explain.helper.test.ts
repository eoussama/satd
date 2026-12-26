import { ESheetProblemCode, parseSheet } from "@satd/dsl";
import { describe, expect, it } from "vitest";

import { explainProblem } from "./explain.helper.ts";



/**
 * @description
 * Read what is said of a text
 *
 * @param source - The text
 * @returns What is said, in the order it stands
 */
function explain(source: string): Array<string> {
  return parseSheet(source).problems.map(({ code, message }) => explainProblem(code, message));
}

describe("what is said of a text with something wrong in it", () => {
  it("should be that a character does not show, with its number, and to delete it", () => {
    expect(explain("a {\u200B }")).toEqual(["There is a character here that does not show (U+200B). It was skipped: delete it."]);
    expect(explain("a { }\uFEFF")).toEqual(["There is a character here that does not show (U+FEFF). It was skipped: delete it."]);
  });

  it("should be what to write in place of what only looks right", () => {
    expect(explain("a { text\uFF1A 1 }")).toContain("\uFF1A was skipped. Write : in its place.");
    expect(explain("a { }\n\u201C b { }")[0]).toBe("\u201C was skipped. Write \" in its place.");
    expect(explain("a { position: 1 \u20142; }")).toContain("\u2014 was skipped. Write - in its place.");
  });

  it("should be where any other can stand", () => {
    expect(explain("a { }\n\u041F\u0440\u0438\u0432\u0435\u0442 b { }")[0]).toBe("\u041F\u0440\u0438\u0432\u0435\u0442 was skipped. Only a text between double quotes can have it.");
    expect(explain("a { shadow: 1 & 2; }")).toContain("& was skipped. Only a text between double quotes can have it.");
  });

  it("should be what the package says of anything else, with the number of what does not show in it", () => {
    expect(explain("a { shdow: 1; }")).toEqual([expect.stringContaining("There is no property \"shdow\".")]);
    expect(explainProblem(ESheetProblemCode.UNKNOWN_PROPERTY, "There is no property \"a\u200Bb\".")).toBe("There is no property \"a[U+200B]b\". U+200B does not show: delete it.");
  });

  it("should know the words the package says it in", () => {
    // The words are of another package. This is what tells that they are still the ones that are looked for.
    expect(parseSheet("&").problems.map(problem => problem.message)).toContain("& starts nothing a sheet has. It was skipped.");
  });
});
