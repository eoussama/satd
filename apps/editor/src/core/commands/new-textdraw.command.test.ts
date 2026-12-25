import type { ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { validateDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { newTextDrawCommand } from "./new-textdraw.command.ts";



/**
 * @description
 * Read the TextDraws the store's document has
 *
 * @returns The TextDraws, in the order of the document
 */
function textdraws(): ReadonlyArray<ITextDraw> {
  return useDocumentStore.getState().history.present.state.textdraws;
}

describe("the new TextDraw command", () => {
  it("should always be available", () => {
    expect(newTextDrawCommand.isAvailable()).toBe(true);
  });

  it("should add a text TextDraw after the ones the document has, each under its own name", () => {
    newTextDrawCommand.run();
    newTextDrawCommand.run();

    expect(textdraws().map(textdraw => textdraw.name)).toEqual(["TextDraw1", "TextDraw2"]);
    expect(textdraws().map(textdraw => textdraw.text)).toEqual(["TextDraw", "TextDraw"]);
    expect(textdraws()[0]?.id).not.toBe(textdraws()[1]?.id);
  });

  it("should add nothing the game would refuse", () => {
    newTextDrawCommand.run();
    newTextDrawCommand.run();

    expect(validateDocument(useDocumentStore.getState().history.present.state)).toEqual([]);
  });

  it("should select the TextDraw it added, in place of what was selected", () => {
    newTextDrawCommand.run();
    newTextDrawCommand.run();

    expect(useDocumentStore.getState().selection).toEqual([textdraws()[1]?.id]);
  });

  it("should be one step, which one undo takes back", () => {
    newTextDrawCommand.run();

    expect(undoLabel(useDocumentStore.getState().history)).toBe("Add TextDraw");
    expect(useDocumentStore.getState().history.past).toHaveLength(1);

    useDocumentStore.getState().undo();

    expect(textdraws()).toEqual([]);
    expect(useDocumentStore.getState().selection).toEqual([]);
  });
});
