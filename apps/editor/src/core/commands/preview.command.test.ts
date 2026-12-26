import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { previewCommand } from "./preview.command.ts";



describe("the preview command", () => {
  it("should open the preview, and close it when it is open", () => {
    expect(previewCommand.isActive?.()).toBe(false);

    previewCommand.run();

    expect(useDialogStore.getState().preview).toBe(true);
    expect(previewCommand.isActive?.()).toBe(true);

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
});
