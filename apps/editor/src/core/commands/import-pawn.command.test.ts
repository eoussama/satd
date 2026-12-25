import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { importPawnCommand } from "./import-pawn.command.ts";



describe("the import from pawn command", () => {
  it("should always be available", () => {
    expect(importPawnCommand.isAvailable()).toBe(true);
  });

  it("should open the dialog, be on while it is open, and close it", () => {
    expect(importPawnCommand.isActive?.()).toBe(false);

    importPawnCommand.run();

    expect(useDialogStore.getState().dialog).toBe(EDialog.IMPORT_PAWN);
    expect(importPawnCommand.isActive?.()).toBe(true);

    importPawnCommand.run();

    expect(useDialogStore.getState().dialog).toBeNull();
  });

  it("should run from a field, and not again and again while its shortcut is held", () => {
    expect(importPawnCommand.shortcuts).toEqual(["mod+i"]);
    expect(importPawnCommand.whileTyping).toBe(true);
    expect(importPawnCommand.repeats).toBe(false);
  });
});
