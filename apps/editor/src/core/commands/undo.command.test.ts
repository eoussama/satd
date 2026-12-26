import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { renameDocument } from "../document/document.helper.ts";
import { loadEngine } from "../sheet/engine.helper.ts";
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

  it("should take back what was just typed in the text, though it is half typed and the first thing that was done", async () => {
    const engine = await loadEngine();

    useSheetStore.getState().open("a { }\n");
    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a" })] }));
    engine?.settleSheet();
    engine?.typeSheet("a  }\n", { start: 2, end: 3, text: "" }, { key: null, joins: true, from: 2, to: 2 });

    expect(useDocumentStore.getState().history.past).toHaveLength(0);
    expect(undoCommand.isAvailable()).toBe(true);
    expect(undoCommand.detail?.()).toBe("Edit as text");

    undoCommand.run();
    engine?.settleSheet();

    expect(useSheetStore.getState().said?.reading.source).toBe("a { }\n");
    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);
    expect(undoCommand.isAvailable()).toBe(false);
  });

  it("should keep undoing while its shortcut is held, and leave a field to undo its own typing", () => {
    expect(undoCommand.repeats).toBe(true);
    expect(undoCommand.whileTyping).toBe(false);
  });
});
