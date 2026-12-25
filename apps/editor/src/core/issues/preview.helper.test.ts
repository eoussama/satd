import type { IPreviewNote } from "../types/preview.type.ts";

import { createTextDraw, EFont, ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EPreviewIssue } from "../enums/preview-issue.enum.ts";
import { EPreviewLack } from "../enums/preview-lack.enum.ts";
import { findPreviewIssues } from "./preview.helper.ts";



const CAR = createTextDraw({ id: "car", name: "Car", font: EFont.PREVIEW, preview: { model: 411 } });
const CRATE = createTextDraw({ id: "crate", name: "Crate", font: EFont.PREVIEW, preview: { model: 1500 } });
const NONE: ReadonlySet<number> = new Set();
const AWAY: IPreviewNote = { model: 411, lack: EPreviewLack.AWAY, reasons: ["Out of reach."] };
const PARTIAL: IPreviewNote = { model: 1500, lack: null, reasons: ["No textures.", "Too near."] };

describe("the issues with the model previews of a document", () => {
  it("should be what each came to, in the order of the document, told apart by whether the folder would help", () => {
    const issues = findPreviewIssues([CRATE, CAR], new Map([["car", AWAY], ["crate", PARTIAL]]), NONE);

    expect(issues.map(({ code, textdrawId, message }) => [code, textdrawId, message])).toEqual([
      [EPreviewIssue.NOTED, "crate", "No textures."],
      [EPreviewIssue.NOTED, "crate", "Too near."],
      [EPreviewIssue.AWAY, "car", "Out of reach."],
    ]);
    expect(issues.every(issue => issue.severity === ESeverity.WARNING)).toBe(true);
  });

  it("should be none for a preview that is as the game shows it, or that was not rendered yet", () => {
    expect(findPreviewIssues([CAR, CRATE], new Map([["car", { model: 411, lack: null, reasons: [] }]]), NONE)).toEqual([]);
    expect(findPreviewIssues([CAR], new Map(), NONE)).toEqual([]);
  });

  it("should leave out what was found of a model the preview no longer shows, and of a TextDraw that is no preview anymore", () => {
    const other = { ...CAR, preview: { ...CAR.preview, model: 400 } };

    expect(findPreviewIssues([other, { ...CRATE, font: EFont.MENU }], new Map([["car", AWAY], ["crate", PARTIAL]]), NONE)).toEqual([]);
  });

  it("should tell a custom model whose files are not in this browser, which is what is said first of it", () => {
    expect(findPreviewIssues([CAR, CRATE], new Map([["car", AWAY], ["crate", PARTIAL]]), new Set([1500])).map(issue => issue.code)).toEqual([
      EPreviewIssue.AWAY,
      EPreviewIssue.LOST,
      EPreviewIssue.NOTED,
    ]);
  });
});
