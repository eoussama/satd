import { undoLabel } from "@satd/history";
import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { deleteCommand } from "./delete.command.ts";



/**
 * @description
 * Add a TextDraw to the store's document
 *
 * @param id - The id of the TextDraw, which its name is made from
 */
function add(id: string): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id.toUpperCase() })));
}

/**
 * @description
 * List the ids of the TextDraws the store's document has
 *
 * @returns The ids, in the order of the document
 */
function ids(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id);
}

describe("the delete command", () => {
  it("should not be available when nothing is selected", () => {
    add("a");

    expect(deleteCommand.isAvailable()).toBe(false);
  });

  it("should delete the selected TextDraws and keep the others", () => {
    add("a");
    add("b");
    add("c");
    useDocumentStore.getState().select(["c", "a"]);

    expect(deleteCommand.isAvailable()).toBe(true);

    deleteCommand.run();

    expect(ids()).toEqual(["b"]);
  });

  it("should leave nothing selected", () => {
    add("a");
    useDocumentStore.getState().select(["a"]);

    deleteCommand.run();

    expect(useDocumentStore.getState().selection).toEqual([]);
    expect(deleteCommand.isAvailable()).toBe(false);
  });

  it("should be one step, which one undo takes back", () => {
    add("a");
    add("b");
    useDocumentStore.getState().select(["a", "b"]);

    deleteCommand.run();

    expect(undoLabel(useDocumentStore.getState().history)).toBe("Delete");

    useDocumentStore.getState().undo();

    expect(ids()).toEqual(["a", "b"]);
  });

  it("should leave Delete and Backspace to a field, and not delete again while they are held", () => {
    expect(deleteCommand.whileTyping).toBe(false);
    expect(deleteCommand.repeats).toBe(false);
  });
});
