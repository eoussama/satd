import { undoLabel } from "@satd/history";
import { createTextDraw, EScope } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { bringToFrontCommand } from "./bring-to-front.command.ts";



/**
 * @description
 * Read the ids of the TextDraws of the store's document
 *
 * @returns The ids, in the order of the document
 */
function order(): string {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id).join("");
}

describe("the bring to front command", () => {
  beforeEach(() => {
    for (const id of ["a", "b", "c"]) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id })));
    }

    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "p", name: "p", scope: EScope.PLAYER })));
  });

  it("should be available while something is selected", () => {
    expect(bringToFrontCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["a"]);

    expect(bringToFrontCommand.isAvailable()).toBe(true);
  });

  it("should move the selected TextDraws over all the others of their scope, as one step", () => {
    const steps = useDocumentStore.getState().history.past.length;

    useDocumentStore.getState().select(["a"]);
    bringToFrontCommand.run();

    expect(order()).toBe("bcap");
    expect(useDocumentStore.getState().history.past).toHaveLength(steps + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Bring to front");
  });

  it("should keep the selection", () => {
    useDocumentStore.getState().select(["a", "b"]);
    bringToFrontCommand.run();

    expect(useDocumentStore.getState().selection).toEqual(["a", "b"]);
  });

  it("should add no step when they are at the front already", () => {
    const { history } = useDocumentStore.getState();

    useDocumentStore.getState().select(["c"]);
    bringToFrontCommand.run();

    expect(useDocumentStore.getState().history).toBe(history);
  });
});
