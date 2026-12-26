import { createTextDraw, EScope } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { pickTextDraw } from "./pick.helper.ts";



/**
 * @description
 * Read what is selected
 *
 * @returns The ids
 */
function selected(): ReadonlyArray<string> {
  return useDocumentStore.getState().selection;
}

describe("a pick outside the list of layers", () => {
  beforeEach(() => {
    useDocumentStore.getState().change("Fill", document => ({
      ...document,
      textdraws: ["a", "b", "c", "d"].map(id => createTextDraw({ id, name: id, scope: id === "b" ? EScope.PLAYER : EScope.GLOBAL })),
    }));
  });

  it("should select the TextDraw alone", () => {
    pickTextDraw("a", { range: false, toggle: false });
    pickTextDraw("c", { range: false, toggle: false });

    expect(selected()).toEqual(["c"]);
  });

  it("should add it to what is selected, or take it out", () => {
    pickTextDraw("a", { range: false, toggle: false });
    pickTextDraw("c", { range: false, toggle: true });

    expect(selected()).toEqual(["a", "c"]);

    pickTextDraw("a", { range: false, toggle: true });

    expect(selected()).toEqual(["c"]);
  });

  it("should stretch from the one picked before, over what the list has between them", () => {
    pickTextDraw("d", { range: false, toggle: false });
    pickTextDraw("a", { range: true, toggle: false });

    // The one that is the player's own is over the others in the list, and not between them.
    expect(selected()).toEqual(["d", "c", "a"]);
  });

  it("should stretch from what was selected on the canvas, which was picked nowhere", () => {
    useDocumentStore.getState().select(["c"]);
    pickTextDraw("a", { range: true, toggle: false });

    expect(selected()).toEqual(["c", "a"]);
  });

  it("should be what the next pick counts from in the list too", () => {
    pickTextDraw("d", { range: false, toggle: false });
    pickTextDraw("c", { range: false, toggle: true });

    expect(useLayersStore.getState()).toMatchObject({ anchor: "c", active: "c" });
  });

  it("should leave everything as it is for what is no TextDraw of the document", () => {
    pickTextDraw("a", { range: false, toggle: false });
    pickTextDraw("gone", { range: false, toggle: false });

    expect(selected()).toEqual(["a"]);
  });
});
