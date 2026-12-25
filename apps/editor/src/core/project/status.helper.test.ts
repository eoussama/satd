import { describe, expect, it } from "vitest";

import { ESaveStatus } from "../enums/save-status.enum.ts";
import { ESaveTone } from "../enums/save-tone.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { describeSaving } from "./status.helper.ts";



describe("what the status bar says of the saving", () => {
  it("should say that everything is saved once the browser keeps the project", () => {
    expect(describeSaving(ESaveStatus.SAVED, null, null, false)).toEqual({
      tone: ESaveTone.DONE,
      text: "Saved",
      hint: "Every change is kept in this browser.",
      actionable: false,
    });
  });

  it("should say that the project is being saved while it is", () => {
    expect(describeSaving(ESaveStatus.SAVING, null, null, false)).toMatchObject({ tone: ESaveTone.BUSY, text: "Saving", actionable: false });
    expect(describeSaving(ESaveStatus.SAVING, null, "hud.satd.json", false)).toMatchObject({ tone: ESaveTone.BUSY, text: "Saving" });
  });

  it("should name the file the project is saved to", () => {
    expect(describeSaving(ESaveStatus.SAVED, null, "hud.satd.json", false)).toMatchObject({ tone: ESaveTone.DONE, text: "Saved to hud.satd.json", actionable: false });
  });

  it("should say that the file is behind, and offer to save it, though the browser keeps the changes", () => {
    const report = describeSaving(ESaveStatus.SAVED, null, "hud.satd.json", true);

    expect(report).toMatchObject({ tone: ESaveTone.BEHIND, text: "hud.satd.json has unsaved changes", actionable: true });
    expect(report.hint).toContain("This browser keeps every change.");
    expect(describeSaving(ESaveStatus.SAVING, null, "hud.satd.json", true).tone).toBe(ESaveTone.BEHIND);
  });

  it("should not call a project behind that has no file", () => {
    expect(describeSaving(ESaveStatus.SAVED, null, null, true).tone).toBe(ESaveTone.DONE);
  });

  it("should say why the browser did not keep the project, and offer to save it to a file", () => {
    expect(describeSaving(ESaveStatus.FAILED, EStorageFailure.UNAVAILABLE, null, false)).toMatchObject({ tone: ESaveTone.FAILED, text: "Not saved: this browser keeps nothing", actionable: true });
    expect(describeSaving(ESaveStatus.FAILED, EStorageFailure.FULL, null, false).text).toBe("Not saved: the storage of this browser is full");
    expect(describeSaving(ESaveStatus.FAILED, EStorageFailure.FAILED, null, false).text).toBe("Not saved: the storage of this browser failed");
    expect(describeSaving(ESaveStatus.FAILED, null, null, false).text).toBe("Not saved: the storage of this browser failed");
  });

  it("should say that the browser keeps a later version of the project, and that reloading opens it", () => {
    const report = describeSaving(ESaveStatus.FAILED, EStorageFailure.ELSEWHERE, null, false);

    expect(report).toMatchObject({ tone: ESaveTone.FAILED, text: "Not saved: this browser keeps a later version", actionable: true });
    expect(report.hint).toContain("Reload to open it as it is kept.");
    expect(describeSaving(ESaveStatus.FAILED, EStorageFailure.FULL, null, false).hint).toBe("Your last changes are only in this window. Save them to a file to keep them, or make room under Game files in the settings.");
  });

  it("should say each reason in words of its own, with what there is to do about it", () => {
    for (const failure of Object.values(EStorageFailure)) {
      const { text, hint } = describeSaving(ESaveStatus.FAILED, failure, null, false);

      expect(text).toMatch(/^Not saved: /);
      expect(hint).toMatch(/file/);
    }
  });

  it("should say that the project is not kept before that its file is behind", () => {
    expect(describeSaving(ESaveStatus.FAILED, EStorageFailure.FULL, "hud.satd.json", true)).toMatchObject({
      tone: ESaveTone.FAILED,
      text: "Not saved: the storage of this browser is full",
      actionable: true,
    });
  });

  it("should say that the project is saved to its file when the file has every change, though the browser keeps none", () => {
    expect(describeSaving(ESaveStatus.FAILED, EStorageFailure.UNAVAILABLE, "hud.satd.json", false)).toEqual({
      tone: ESaveTone.DONE,
      text: "Saved to hud.satd.json",
      hint: "The file has every change. This browser keeps none of them.",
      actionable: false,
    });
  });
});
