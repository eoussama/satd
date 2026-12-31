import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { isCovered, isDialogOpen, toggleDialog } from "./dialog.helper.ts";



describe("a dialog that exports or imports", () => {
  it("should open, and close when it is open", () => {
    expect(isDialogOpen(EDialog.EXPORT_PAWN)).toBe(false);

    toggleDialog(EDialog.EXPORT_PAWN);

    expect(isDialogOpen(EDialog.EXPORT_PAWN)).toBe(true);

    toggleDialog(EDialog.EXPORT_PAWN);

    expect(useDialogStore.getState().dialog).toBeNull();
  });

  it("should take the place of another", () => {
    toggleDialog(EDialog.EXPORT_PAWN);
    toggleDialog(EDialog.EXPORT_PICTURE);

    expect(isDialogOpen(EDialog.EXPORT_PAWN)).toBe(false);
    expect(isDialogOpen(EDialog.EXPORT_PICTURE)).toBe(true);
  });
});

describe("what lies over the editor", () => {
  it("should be nothing to start with", () => {
    expect(isCovered(useDialogStore.getState())).toBe(false);
  });

  it.each([
    ["the preview", () => useDialogStore.getState().openPreview()],
    ["the settings", () => useDialogStore.getState().openSettings()],
    ["the custom models", () => useDialogStore.getState().openCustoms()],
    ["a dialog", () => useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN)],
    ["the command menu", () => useDialogStore.getState().openMenu()],
    ["a question", () => void useDialogStore.getState().ask({ title: "Sure?", message: "", confirm: "Yes", destructive: false, alternative: null })],
  ])("should be %s", (_, open) => {
    open();

    expect(isCovered(useDialogStore.getState())).toBe(true);
  });
});
