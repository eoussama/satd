import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { exportPictureCommand } from "./export-picture.command.ts";



describe("the export as a picture command", () => {
  it("should always be available, with or without the files of a game", () => {
    expect(exportPictureCommand.isAvailable()).toBe(true);
  });

  it("should open the dialog, be on while it is open, and close it", () => {
    expect(exportPictureCommand.isActive?.()).toBe(false);

    exportPictureCommand.run();

    expect(useDialogStore.getState().dialog).toBe(EDialog.EXPORT_PICTURE);
    expect(exportPictureCommand.isActive?.()).toBe(true);

    exportPictureCommand.run();

    expect(useDialogStore.getState().dialog).toBeNull();
  });

  it("should run from a field, and not again and again while its shortcut is held", () => {
    expect(exportPictureCommand.shortcuts).toEqual(["mod+shift+e"]);
    expect(exportPictureCommand.whileTyping).toBe(true);
    expect(exportPictureCommand.repeats).toBe(false);
  });
});
