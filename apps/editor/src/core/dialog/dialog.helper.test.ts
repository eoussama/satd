import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { isDialogOpen, toggleDialog } from "./dialog.helper.ts";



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
