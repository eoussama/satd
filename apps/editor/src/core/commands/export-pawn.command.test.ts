import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { exportPawnCommand } from "./export-pawn.command.ts";



describe("the export to pawn command", () => {
  it("should always be available, with or without a TextDraw to write", () => {
    expect(exportPawnCommand.isAvailable()).toBe(true);
  });

  it("should open the dialog, be on while it is open, and close it", () => {
    expect(exportPawnCommand.isActive?.()).toBe(false);

    exportPawnCommand.run();

    expect(useDialogStore.getState().dialog).toBe(EDialog.EXPORT_PAWN);
    expect(exportPawnCommand.isActive?.()).toBe(true);

    exportPawnCommand.run();

    expect(useDialogStore.getState().dialog).toBeNull();
  });

  it("should run from a field, and not again and again while its shortcut is held", () => {
    expect(exportPawnCommand.shortcuts).toEqual(["mod+e"]);
    expect(exportPawnCommand.whileTyping).toBe(true);
    expect(exportPawnCommand.repeats).toBe(false);
  });
});
