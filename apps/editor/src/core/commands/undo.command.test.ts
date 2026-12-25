import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { renameDocument } from "../document/document.helper.ts";
import { undoCommand } from "./undo.command.ts";



describe("the undo command", () => {
  it("should not be available when there is nothing to undo", () => {
    expect(undoCommand.isAvailable()).toBe(false);
    expect(undoCommand.detail?.()).toBeNull();
  });

  it("should be available once the document has changed, and tell the step it would take back", () => {
    useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Speedometer"));

    expect(undoCommand.isAvailable()).toBe(true);
    expect(undoCommand.detail?.()).toBe("Rename document");
  });

  it("should take the last step back", () => {
    useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Speedometer"));

    undoCommand.run();

    expect(useDocumentStore.getState().history.present.state.name).toBe("Untitled");
    expect(undoCommand.isAvailable()).toBe(false);
  });

  it("should keep undoing while its shortcut is held, and leave a field to undo its own typing", () => {
    expect(undoCommand.repeats).toBe(true);
    expect(undoCommand.whileTyping).toBe(false);
  });
});
