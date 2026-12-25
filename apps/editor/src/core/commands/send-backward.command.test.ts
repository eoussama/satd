import { undoLabel } from "@satd/history";
import { createTextDraw, EScope } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { sendBackwardCommand } from "./send-backward.command.ts";



/**
 * @description
 * Read the ids of the TextDraws of the store's document
 *
 * @returns The ids, in the order of the document
 */
function order(): string {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id).join("");
}

describe("the send backward command", () => {
  beforeEach(() => {
    for (const id of ["a", "b", "c"]) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id })));
    }

    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "p", name: "p", scope: EScope.PLAYER })));
  });

  it("should be available while something is selected", () => {
    expect(sendBackwardCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["c"]);

    expect(sendBackwardCommand.isAvailable()).toBe(true);
  });

  it("should move the selected TextDraws under the one before them in their scope, a step each time", () => {
    useDocumentStore.getState().select(["c"]);
    sendBackwardCommand.run();

    expect(order()).toBe("acbp");
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Send backward");

    sendBackwardCommand.run();

    expect(order()).toBe("cabp");
    expect(useDocumentStore.getState().selection).toEqual(["c"]);
  });

  it("should add no step when they are at the back already", () => {
    const { history } = useDocumentStore.getState();

    useDocumentStore.getState().select(["a", "p"]);
    sendBackwardCommand.run();

    expect(useDocumentStore.getState().history).toBe(history);
  });
});
