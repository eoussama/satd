import { undoLabel } from "@satd/history";
import { createDocument, createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { giveName } from "./rename.helper.ts";



/**
 * @description
 * Read the id and the name of each TextDraw of the store's document
 *
 * @returns Each id with its name
 */
function read(): Array<ReadonlyArray<string>> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => [textdraw.id, textdraw.name]);
}

describe("giving a TextDraw another name", () => {
  beforeEach(() => {
    useDocumentStore.getState().open(createDocument({ name: "Untitled", textdraws: [createTextDraw({ id: "Row", name: "Row" }), createTextDraw({ id: "old", name: "Title" })] }));
    useDocumentStore.getState().select(["old", "Row"]);
    useDocumentStore.getState().setHidden(["Row"], true);
    useLayersStore.getState().track("Row", "Row");
  });

  it("should be one step, after which it is selected, hidden and shown in the layers as before", () => {
    giveName("Row", " Line ");

    expect(read()).toEqual([["Line", "Line"], ["old", "Title"]]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Rename");
    expect(useDocumentStore.getState().selection).toEqual(["old", "Line"]);
    expect(useDocumentStore.getState().hidden.has("Line")).toBe(true);
    expect(useLayersStore.getState()).toMatchObject({ anchor: "Line", active: "Line" });

    useDocumentStore.getState().undo();

    expect(read()).toEqual([["Row", "Row"], ["old", "Title"]]);
    expect(useDocumentStore.getState().selection).toEqual(["old", "Row"]);
    expect(useDocumentStore.getState().hidden.has("Row")).toBe(true);
  });

  it("should keep an id that did not come from the name", () => {
    giveName("old", "Heading");

    expect(read()).toEqual([["Row", "Row"], ["old", "Heading"]]);
  });

  it("should do nothing with a name it cannot take", () => {
    giveName("Row", "Title");

    expect(useDocumentStore.getState().history.past).toEqual([]);
  });
});
