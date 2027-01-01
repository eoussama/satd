import type { IIssue } from "../../src/types/issue.type.ts";
import type { ITextDraw, TTextDrawInit } from "../../src/types/textdraw.type.ts";

import { describe, expect, it } from "vitest";

import { EIssueCode } from "../../src/enums/issue-code.enum.ts";
import { EScope } from "../../src/enums/scope.enum.ts";
import { ESeverity } from "../../src/enums/severity.enum.ts";
import { createDocument } from "../../src/helpers/document.helper.ts";
import { validateName } from "../../src/helpers/name-issue.helper.ts";
import { createTextDraw } from "../../src/helpers/textdraw.helper.ts";
import { validateDocument } from "../../src/helpers/validation.helper.ts";



/**
 * @description
 * Create a TextDraw to check, which is the default one but for what it is given
 *
 * @param init - Whatever differs from the defaults
 * @returns The TextDraw
 */
function make(init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id: "a", name: "gTest", ...init });
}

/**
 * @description
 * Keep the codes of a list of issues, which is what most tests compare
 *
 * @param issues - The issues
 * @returns Their codes, in the same order
 */
function codesOf(issues: Array<IIssue>): Array<string> {
  return issues.map(issue => issue.code);
}

describe("validateName", () => {
  /**
   * @description
   * A document of three TextDraws, two of them global and one per-player
   */
  const DOCUMENT = createDocument({
    name: "Speedometer",
    textdraws: [make({ id: "a", name: "gSpeed" }), make({ id: "b", name: "gFuel", scope: EScope.PLAYER }), make({ id: "c", name: "gGear" })],
  });

  it("should take a name a Pawn variable can have and no other TextDraw has", () => {
    expect(validateName(DOCUMENT, "a", "gRpm")).toEqual([]);
    expect(validateName(DOCUMENT, "b", "_fuel@2")).toEqual([]);
  });

  it("should take the name the TextDraw has already", () => {
    expect(validateName(DOCUMENT, "a", "gSpeed")).toEqual([]);
    expect(validateName(DOCUMENT, "c", "gGear")).toEqual([]);
  });

  it("should refuse a name no Pawn variable can have, as a document does", () => {
    const [issue] = validateDocument(createDocument({ name: "One", textdraws: [make({ id: "a", name: "my hud 1" })] }));

    expect(validateName(DOCUMENT, "a", "my hud 1")).toEqual([issue]);
    expect(issue?.code).toBe(EIssueCode.INVALID_NAME);
    expect(issue?.severity).toBe(ESeverity.ERROR);
  });

  it("should refuse an empty name and a name with a space around it, which it does not take off", () => {
    expect(codesOf(validateName(DOCUMENT, "a", ""))).toEqual([EIssueCode.INVALID_NAME]);
    expect(codesOf(validateName(DOCUMENT, "a", " gRpm "))).toEqual([EIssueCode.INVALID_NAME]);
  });

  it("should refuse the name of a TextDraw that comes after, which a document tells of that one only", () => {
    expect(validateName(DOCUMENT, "a", "gGear")).toEqual([{
      code: EIssueCode.DUPLICATE_NAME,
      severity: ESeverity.ERROR,
      textdrawId: "a",
      message: "Another TextDraw is named gGear too, so the two would be exported as one Pawn variable.",
    }]);
  });

  it("should refuse the name of a TextDraw that comes before, whatever their scopes", () => {
    expect(codesOf(validateName(DOCUMENT, "c", "gSpeed"))).toEqual([EIssueCode.DUPLICATE_NAME]);
    expect(codesOf(validateName(DOCUMENT, "c", "gFuel"))).toEqual([EIssueCode.DUPLICATE_NAME]);
    expect(codesOf(validateName(DOCUMENT, "b", "gSpeed"))).toEqual([EIssueCode.DUPLICATE_NAME]);
  });

  it("should tell names apart by their case, as Pawn does", () => {
    expect(validateName(DOCUMENT, "a", "ggear")).toEqual([]);
    expect(validateName(DOCUMENT, "a", "GGEAR")).toEqual([]);
  });

  it("should check a name for a TextDraw the document does not have yet against all of its TextDraws", () => {
    expect(validateName(DOCUMENT, "new", "gRpm")).toEqual([]);
    expect(validateName(DOCUMENT, "new", "gSpeed").map(issue => [issue.code, issue.textdrawId])).toEqual([[EIssueCode.DUPLICATE_NAME, "new"]]);
  });

  it("should tell both of a name that no variable can have and that another TextDraw has", () => {
    const document = createDocument({ name: "One", textdraws: [make({ id: "a", name: "my hud" }), make({ id: "b", name: "gBox" })] });

    expect(codesOf(validateName(document, "b", "my hud"))).toEqual([EIssueCode.INVALID_NAME, EIssueCode.DUPLICATE_NAME]);
    expect(codesOf(validateName(document, "a", "my hud"))).toEqual([EIssueCode.INVALID_NAME]);
  });

  it("should take any name in a document with no TextDraw, as long as a variable can have it", () => {
    const empty = createDocument({ name: "Empty" });

    expect(validateName(empty, "a", "gFirst")).toEqual([]);
    expect(codesOf(validateName(empty, "a", "new"))).toEqual([EIssueCode.INVALID_NAME]);
  });

  it("should look at the names alone, whatever else is wrong with the document", () => {
    const document = createDocument({ name: "One", textdraws: [make({ id: "a", name: "gA", text: "" }), make({ id: "a", name: "gB", shadow: 999 })] });

    expect(validateName(document, "c", "gC")).toEqual([]);
  });

  it("should leave the document as it is", () => {
    const before = JSON.stringify(DOCUMENT);

    validateName(DOCUMENT, "a", "gGear");

    expect(JSON.stringify(DOCUMENT)).toBe(before);
  });
});
