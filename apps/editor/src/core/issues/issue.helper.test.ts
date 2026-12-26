import type { IIssue } from "@satd/model";

import type { IEditorIssue } from "../types/issue.type.ts";

import { EIssueCode, ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ETextIssue } from "../enums/text-issue.enum.ts";
import { countIssues, formatIssueCount, formatSeverity, getWorstSeverity, isSameIssues, toSeverities } from "./issue.helper.ts";



const ERROR: IIssue = { code: EIssueCode.EMPTY_TEXT, severity: ESeverity.ERROR, textdrawId: "a", message: "The text is empty." };
const WARNING: IIssue = { code: EIssueCode.EMBEDDED_COLOR, severity: ESeverity.WARNING, textdrawId: "a", message: "The text holds a color." };
const OTHER: IIssue = { code: EIssueCode.NOT_CLICKABLE, severity: ESeverity.WARNING, textdrawId: "b", message: "Nothing to click." };
const NOTE: IEditorIssue = { code: ETextIssue.SPACE_AT_END, severity: null, textdrawId: "c", message: "It ends in a space." };
const WHOLE: IIssue = { code: EIssueCode.TOO_MANY_TEXTURES, severity: ESeverity.WARNING, textdrawId: null, message: "Too many textures." };

describe("the issues of a document", () => {
  describe("the worst of each TextDraw", () => {
    it("should be the severity of its only issue", () => {
      expect([...toSeverities([OTHER])]).toEqual([["b", ESeverity.WARNING]]);
    });

    it("should be an error for a TextDraw with an error and a warning, whichever comes first", () => {
      expect(toSeverities([ERROR, WARNING]).get("a")).toBe(ESeverity.ERROR);
      expect(toSeverities([WARNING, ERROR]).get("a")).toBe(ESeverity.ERROR);
    });

    it("should leave out an issue with the document as a whole, and a TextDraw without an issue", () => {
      const severities = toSeverities([WHOLE, OTHER]);

      expect(severities.size).toBe(1);
      expect(severities.has("a")).toBe(false);
    });
  });

  describe("the worst of all", () => {
    it("should be an error as soon as there is one, a warning otherwise, and nothing for no issue", () => {
      expect(getWorstSeverity([WARNING, ERROR, OTHER])).toBe(ESeverity.ERROR);
      expect(getWorstSeverity([WARNING, OTHER])).toBe(ESeverity.WARNING);
      expect(getWorstSeverity([])).toBeNull();
    });

    it("should be nothing for notes, which are not counted and mark no TextDraw", () => {
      expect(getWorstSeverity([NOTE])).toBeNull();
      expect(getWorstSeverity([NOTE, WARNING])).toBe(ESeverity.WARNING);
      expect(countIssues([NOTE, WARNING, NOTE, ERROR])).toBe(2);
      expect(toSeverities([NOTE]).size).toBe(0);
    });
  });

  describe("compared", () => {
    it("should be the same when each issue says what the other at its place says", () => {
      expect(isSameIssues([ERROR, OTHER], [{ ...ERROR }, { ...OTHER }])).toBe(true);
      expect(isSameIssues([], [])).toBe(true);
    });

    it("should differ by a count, an order, a TextDraw, a rule or a message", () => {
      expect(isSameIssues([ERROR], [ERROR, OTHER])).toBe(false);
      expect(isSameIssues([ERROR, OTHER], [OTHER, ERROR])).toBe(false);
      expect(isSameIssues([ERROR], [{ ...ERROR, textdrawId: "b" }])).toBe(false);
      expect(isSameIssues([ERROR], [{ ...ERROR, code: EIssueCode.LEADING_ASTERISK }])).toBe(false);
      expect(isSameIssues([ERROR], [{ ...ERROR, message: "Another." }])).toBe(false);
      expect(isSameIssues([ERROR], [{ ...ERROR, severity: ESeverity.WARNING }])).toBe(false);
    });
  });

  describe("in words", () => {
    it("should count the issues", () => {
      expect(formatIssueCount(0)).toBe("No issues");
      expect(formatIssueCount(1)).toBe("1 issue");
      expect(formatIssueCount(12)).toBe("12 issues");
    });

    it("should name a severity", () => {
      expect(formatSeverity(ESeverity.ERROR)).toBe("Error");
      expect(formatSeverity(ESeverity.WARNING)).toBe("Warning");
    });
  });
});
