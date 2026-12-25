import { undoLabel } from "@satd/history";
import { createTextDraw, EScope } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { bringForwardCommand } from "./bring-forward.command.ts";



/**
 * @description
 * Read the ids of the TextDraws of the store's document
 *
 * @returns The ids, in the order of the document
 */
function order(): string {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id).join("");
}

describe("the bring forward command", () => {
  beforeEach(() => {
    for (const id of ["a", "b", "c"]) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id })));
    }

    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "p", name: "p", scope: EScope.PLAYER })));
  });

  it("should be available while something is selected", () => {
    expect(bringForwardCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["a"]);

    expect(bringForwardCommand.isAvailable()).toBe(true);
  });

  it("should move the selected TextDraws over the next one of their scope, a step each time", () => {
    useDocumentStore.getState().select(["a"]);
    bringForwardCommand.run();

    expect(order()).toBe("bacp");
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Bring forward");

    bringForwardCommand.run();

    expect(order()).toBe("bcap");
    expect(useDocumentStore.getState().selection).toEqual(["a"]);
  });

  it("should add no step when they are at the front already", () => {
    const { history } = useDocumentStore.getState();

    useDocumentStore.getState().select(["c", "p"]);
    bringForwardCommand.run();

    expect(useDocumentStore.getState().history).toBe(history);
  });
});
