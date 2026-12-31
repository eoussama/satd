import { undoLabel } from "@satd/history";
import { createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { ECommand } from "../enums/command.enum.ts";
import { findCommand, runCommand } from "./command.helper.ts";



/**
 * @description
 * Read where the TextDraws of the store's document are
 *
 * @returns The x and the y of each, in the order of the document
 */
function places(): Array<ReadonlyArray<number>> {
  return useDocumentStore.getState().history.present.state.textdraws.map(({ position }) => [position.x, position.y]);
}

describe("the flip commands", () => {
  beforeEach(() => {
    addSprite("a", 100, 100, 20, 30);
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "text", name: "text", text: "Hello", position: { x: 10, y: 10 } })));
    useDocumentStore.getState().select(["a", "text"]);
  });

  it("should mirror the selected pictures where they are, as one step, and leave text alone", () => {
    const { textdraws } = useDocumentStore.getState().history.present.state;

    runCommand(ECommand.FLIP_HORIZONTALLY);

    expect(useDocumentStore.getState().history.present.state.textdraws[0]).toMatchObject({ position: { x: 120, y: 100 }, textSize: { x: -20, y: 30 } });
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Mirror horizontally");

    runCommand(ECommand.FLIP_VERTICALLY);

    expect(places()).toEqual([[120, 130], [10, 10]]);
    expect(useDocumentStore.getState().history.present.state.textdraws[1]).toBe(textdraws[1]);
  });

  it("should not be available while no picture is selected, or only a locked one", () => {
    const flip = findCommand(ECommand.FLIP_HORIZONTALLY);

    expect(flip?.isAvailable()).toBe(true);

    useDocumentStore.getState().select(["text"]);

    expect(flip?.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["a"]);
    useDocumentStore.getState().setLocked(["a"], true);

    expect(flip?.isAvailable()).toBe(false);
  });
});
