import { undoLabel } from "@satd/history";
import { createTextDraw, EScope } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { sendToBackCommand } from "./send-to-back.command.ts";



/**
 * @description
 * Read the ids of the TextDraws of the store's document
 *
 * @returns The ids, in the order of the document
 */
function order(): string {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id).join("");
}

describe("the send to back command", () => {
  beforeEach(() => {
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "p", name: "p", scope: EScope.PLAYER })));

    for (const id of ["a", "b", "c"]) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id })));
    }
  });

  it("should be available while something is selected", () => {
    expect(sendToBackCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["c"]);

    expect(sendToBackCommand.isAvailable()).toBe(true);
  });

  it("should move the selected TextDraws under all the others of their scope, as one step", () => {
    const steps = useDocumentStore.getState().history.past.length;

    useDocumentStore.getState().select(["c"]);
    sendToBackCommand.run();

    expect(order()).toBe("pcab");
    expect(useDocumentStore.getState().history.past).toHaveLength(steps + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Send to back");
  });

  it("should add no step when they are at the back already", () => {
    const { history } = useDocumentStore.getState();

    useDocumentStore.getState().select(["a"]);
    sendToBackCommand.run();

    expect(useDocumentStore.getState().history).toBe(history);
  });
});
