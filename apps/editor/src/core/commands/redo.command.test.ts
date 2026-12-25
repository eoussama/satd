import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { renameDocument } from "../document/document.helper.ts";
import { redoCommand } from "./redo.command.ts";



describe("the redo command", () => {
  it("should not be available when nothing was undone", () => {
    useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Speedometer"));

    expect(redoCommand.isAvailable()).toBe(false);
    expect(redoCommand.detail?.()).toBeNull();
  });

  it("should be available once a step is undone, and tell the step it would bring back", () => {
    useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Speedometer"));
    useDocumentStore.getState().undo();

    expect(redoCommand.isAvailable()).toBe(true);
    expect(redoCommand.detail?.()).toBe("Rename document");
  });

  it("should bring back the step that was undone last", () => {
    useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Speedometer"));
    useDocumentStore.getState().undo();

    redoCommand.run();

    expect(useDocumentStore.getState().history.present.state.name).toBe("Speedometer");
    expect(redoCommand.isAvailable()).toBe(false);
  });

  it("should keep redoing while its shortcut is held, and leave a field to redo its own typing", () => {
    expect(redoCommand.repeats).toBe(true);
    expect(redoCommand.whileTyping).toBe(false);
  });
});
