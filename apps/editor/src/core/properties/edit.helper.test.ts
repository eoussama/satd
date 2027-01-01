import { undoLabel } from "@satd/history";
import { createDocument, createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { NUMBER_FIELDS } from "../consts/number-fields.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { changeSelection, editTextDraws, toSetEdit, updateSelectionGesture } from "./edit.helper.ts";



const DOCUMENT = createDocument({
  name: "Untitled",
  textdraws: ["a", "b", "c"].map((id, index) => createTextDraw({ id, name: id, position: { x: index * 10, y: 0 } })),
});

/**
 * @description
 * Read the x of each TextDraw of the store's document
 *
 * @returns The x of each, in the order of the document
 */
function xs(): Array<number> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.position.x);
}

describe("editing TextDraws", () => {
  describe("of a document", () => {
    it("should change the TextDraws that are picked, and leave the others as they are", () => {
      const edited = editTextDraws(DOCUMENT, ["a", "c"], toSetEdit(NUMBER_FIELDS.positionX, 99));

      expect(edited.textdraws.map(textdraw => textdraw.position.x)).toEqual([99, 10, 99]);
      expect(edited.textdraws[1]).toBe(DOCUMENT.textdraws[1]);
      expect(DOCUMENT.textdraws[0]?.position.x).toBe(0);
    });

    it("should be the same document when the change changes none of them", () => {
      expect(editTextDraws(DOCUMENT, ["b"], toSetEdit(NUMBER_FIELDS.positionX, 10))).toBe(DOCUMENT);
      expect(editTextDraws(DOCUMENT, [], toSetEdit(NUMBER_FIELDS.positionX, 99))).toBe(DOCUMENT);
      expect(editTextDraws(DOCUMENT, ["z"], toSetEdit(NUMBER_FIELDS.positionX, 99))).toBe(DOCUMENT);
    });

    it("should leave a TextDraw that has the value already as the very TextDraw it was", () => {
      const edited = editTextDraws(DOCUMENT, ["a", "b"], toSetEdit(NUMBER_FIELDS.positionX, 10));

      expect(edited.textdraws[1]).toBe(DOCUMENT.textdraws[1]);
      expect(edited.textdraws[0]?.position.x).toBe(10);
    });
  });

  describe("that are selected", () => {
    beforeEach(() => {
      for (const textdraw of DOCUMENT.textdraws) {
        useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, textdraw));
      }

      useDocumentStore.getState().select(["a", "b"]);
    });

    it("should change every selected TextDraw as one step, under its name", () => {
      const steps = useDocumentStore.getState().history.past.length;

      changeSelection("Move", toSetEdit(NUMBER_FIELDS.positionX, 50));

      expect(xs()).toEqual([50, 50, 20]);
      expect(useDocumentStore.getState().history.past).toHaveLength(steps + 1);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Move");

      useDocumentStore.getState().undo();

      expect(xs()).toEqual([0, 10, 20]);
    });

    it("should add no step for a change that changes nothing", () => {
      useDocumentStore.getState().select(["b"]);

      const { history } = useDocumentStore.getState();

      changeSelection("Move", toSetEdit(NUMBER_FIELDS.positionX, 10));

      expect(useDocumentStore.getState().history).toBe(history);
    });

    it("should make one step of changes made under the same key, and another under another", () => {
      const steps = useDocumentStore.getState().history.past.length;

      changeSelection("Move", toSetEdit(NUMBER_FIELDS.positionX, 50), "x:1");
      changeSelection("Move", toSetEdit(NUMBER_FIELDS.positionX, 51), "x:1");
      changeSelection("Move", toSetEdit(NUMBER_FIELDS.positionX, 52), "x:2");

      expect(useDocumentStore.getState().history.past).toHaveLength(steps + 2);
      expect(xs()).toEqual([52, 52, 20]);
    });

    it("should change each selected TextDraw from what it was when a gesture began, and make one step of it", () => {
      const steps = useDocumentStore.getState().history.past.length;
      const { read, write } = NUMBER_FIELDS.positionX;

      useDocumentStore.getState().beginGesture("Move");
      updateSelectionGesture(textdraw => write(textdraw, read(textdraw) + 5));
      updateSelectionGesture(textdraw => write(textdraw, read(textdraw) + 7));

      expect(xs()).toEqual([7, 17, 20]);

      useDocumentStore.getState().commitGesture();

      expect(useDocumentStore.getState().history.past).toHaveLength(steps + 1);

      useDocumentStore.getState().undo();

      expect(xs()).toEqual([0, 10, 20]);
    });

    it("should do nothing to a gesture that is not open", () => {
      const { history } = useDocumentStore.getState();

      updateSelectionGesture(toSetEdit(NUMBER_FIELDS.positionX, 99));

      expect(useDocumentStore.getState().history).toBe(history);
    });
  });
});
