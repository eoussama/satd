import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { previewCommand } from "./preview.command.ts";



describe("the preview command", () => {
  it("should open the preview, and close it when it is open", () => {
    previewCommand.run();

    expect(useDialogStore.getState().preview).toBe(true);

    previewCommand.run();

    expect(useDialogStore.getState().preview).toBe(false);
  });

  it("should not open over a drag that goes on", () => {
    useDocumentStore.getState().beginGesture("Move");
    previewCommand.run();

    expect(useDialogStore.getState().preview).toBe(false);

    useDocumentStore.getState().cancelGesture();
    previewCommand.run();

    expect(useDialogStore.getState().preview).toBe(true);
  });

  it("should not open over a dialog, which goes on as it was", () => {
    useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN);
    previewCommand.run();

    expect(useDialogStore.getState()).toMatchObject({ preview: false, dialog: EDialog.IMPORT_PAWN });

    useDialogStore.getState().openSettings(ESettingsSection.GAME);
    previewCommand.run();

    expect(useDialogStore.getState()).toMatchObject({ preview: false, settings: true });
  });

  it("should lead back to the preview from what lies over it", () => {
    previewCommand.run();
    useDialogStore.getState().openSettings(ESettingsSection.GAME);
    previewCommand.run();

    expect(useDialogStore.getState()).toMatchObject({ preview: true, settings: false });

    useDialogStore.getState().openMenu();
    previewCommand.run();

    expect(useDialogStore.getState()).toMatchObject({ preview: true, menu: false });
  });

  it("should have the field that is typed in hear that it is left, as it closes", () => {
    const field = document.body.appendChild(document.createElement("input"));
    let isLeft = false;

    field.addEventListener("blur", () => {
      isLeft = useDialogStore.getState().preview;
    });
    previewCommand.run();
    field.focus();
    previewCommand.run();
    field.remove();

    expect(isLeft).toBe(true);
    expect(useDialogStore.getState().preview).toBe(false);
  });
});
