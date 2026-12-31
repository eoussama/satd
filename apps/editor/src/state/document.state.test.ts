import type { IDocument } from "@satd/model";

import { canRedo, canUndo, redoLabel, undoLabel } from "@satd/history";
import { createDocument, createTextDraw, groupMembers, moveTextDraw, ungroupMembers } from "@satd/model";
import { EAxis } from "@satd/snap";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { addTextDraw, removeTextDraws, renameDocument } from "../core/document/document.helper.ts";
import { getGuides, withGuides } from "../core/guide/keep.helper.ts";
import { useDocumentStore } from "./document.state.ts";



/**
 * @description
 * Read the document as the store has it now
 *
 * @returns The present document
 */
function present(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * Add a TextDraw to the store's document, as one step
 *
 * @param id - The id of the TextDraw, which its name is made from
 */
function add(id: string): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id.toUpperCase() })));
}

/**
 * @description
 * Make a change that moves a TextDraw to the right
 *
 * @param id - The id of the TextDraw to move
 * @param x - How far to move it, in canvas units
 * @returns The change
 */
function moveBy(id: string, x: number): (document: IDocument) => IDocument {
  return document => ({
    ...document,
    textdraws: document.textdraws.map(textdraw => textdraw.id === id ? moveTextDraw(textdraw, { x, y: 0 }) : textdraw),
  });
}

describe("the document store", () => {
  describe("starting", () => {
    it("should start with an empty document that has a name", () => {
      expect(present()).toEqual({ version: 1, name: "Untitled", textdraws: [], groups: [], palettes: [] });
    });

    it("should start with nothing to undo, nothing to redo and nothing selected", () => {
      const { history, selection } = useDocumentStore.getState();

      expect(canUndo(history)).toBe(false);
      expect(canRedo(history)).toBe(false);
      expect(selection).toEqual([]);
    });
  });

  describe("changing the document", () => {
    it("should make the changed document the present one", () => {
      useDocumentStore.getState().change("Rename project", document => renameDocument(document, "Speedometer"));

      expect(present().name).toBe("Speedometer");
    });

    it("should record one step under its label, which one undo takes back", () => {
      add("a");

      expect(useDocumentStore.getState().history.past).toHaveLength(1);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Add TextDraw");

      useDocumentStore.getState().undo();

      expect(present().textdraws).toEqual([]);
      expect(canUndo(useDocumentStore.getState().history)).toBe(false);
    });

    it("should hand the updater the document as it is now", () => {
      add("a");

      const updater = vi.fn((document: IDocument) => document);

      useDocumentStore.getState().change("Nothing", updater);

      expect(updater).toHaveBeenCalledExactlyOnceWith(present());
    });

    it("should record nothing, and tell no listener, when the updater returns the document it was given", () => {
      add("a");

      const listener = vi.fn();
      const unsubscribe = useDocumentStore.subscribe(listener);

      useDocumentStore.getState().change("Rename project", document => renameDocument(document, "Untitled"));
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
    });

    it("should record each change as a step of its own when no key joins them", () => {
      add("a");
      useDocumentStore.getState().change("Move", moveBy("a", 1));
      useDocumentStore.getState().change("Move", moveBy("a", 1));

      expect(useDocumentStore.getState().history.past).toHaveLength(3);
    });

    it("should make one step of the changes recorded under one key", () => {
      add("a");
      useDocumentStore.getState().change("Move", moveBy("a", 1), "nudge:a");
      useDocumentStore.getState().change("Move", moveBy("a", 1), "nudge:a");
      useDocumentStore.getState().change("Move", moveBy("a", 1), "nudge:a");

      expect(useDocumentStore.getState().history.past).toHaveLength(2);
      expect(present().textdraws[0]?.position.x).toBe(3);

      useDocumentStore.getState().undo();

      expect(present().textdraws[0]?.position.x).toBe(0);
    });

    it("should record no change that comes to a number no file can hold, in one go or little by little, after which nobody could open the project again", () => {
      add("a");

      const { history } = useDocumentStore.getState();

      useDocumentStore.getState().change("Move", moveBy("a", Infinity));
      useDocumentStore.getState().beginGesture("Move");
      useDocumentStore.getState().updateGesture(moveBy("a", Number.NaN));
      useDocumentStore.getState().commitGesture();

      expect(useDocumentStore.getState().history.past).toHaveLength(history.past.length);
      expect(present()).toBe(history.present.state);
    });

    it("should forget what was undone", () => {
      add("a");
      useDocumentStore.getState().undo();
      add("b");

      expect(canRedo(useDocumentStore.getState().history)).toBe(false);
      expect(present().textdraws.map(textdraw => textdraw.id)).toEqual(["b"]);
    });
  });

  describe("a gesture", () => {
    beforeEach(() => {
      add("a");
    });

    it("should record nothing when it begins", () => {
      useDocumentStore.getState().beginGesture("Move");

      expect(useDocumentStore.getState().history.past).toHaveLength(1);
      expect(useDocumentStore.getState().history.gesture).not.toBeNull();
    });

    it("should be one step however many times it moves on, which one undo takes back", () => {
      const { beginGesture, updateGesture, commitGesture, undo } = useDocumentStore.getState();

      beginGesture("Move");
      updateGesture(moveBy("a", 5));
      updateGesture(moveBy("a", 12));
      updateGesture(moveBy("a", 30));
      commitGesture();

      expect(useDocumentStore.getState().history.past).toHaveLength(2);
      expect(useDocumentStore.getState().history.gesture).toBeNull();
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Move");
      expect(present().textdraws[0]?.position.x).toBe(30);

      undo();

      expect(present().textdraws[0]?.position.x).toBe(0);
    });

    it("should hand the updater the document the gesture began at, each time", () => {
      const origin = present();
      const updater = vi.fn(moveBy("a", 5));

      useDocumentStore.getState().beginGesture("Move");
      useDocumentStore.getState().updateGesture(updater);
      useDocumentStore.getState().updateGesture(updater);

      expect(updater).toHaveBeenCalledTimes(2);
      expect(updater).toHaveBeenNthCalledWith(1, origin);
      expect(updater).toHaveBeenNthCalledWith(2, origin);
      expect(present().textdraws[0]?.position.x).toBe(5);
    });

    it("should take back what it changed when it is canceled, as if it had never begun", () => {
      const before = useDocumentStore.getState().history;

      useDocumentStore.getState().beginGesture("Move");
      useDocumentStore.getState().updateGesture(moveBy("a", 5));
      useDocumentStore.getState().cancelGesture();

      expect(useDocumentStore.getState().history).toBe(before);
    });

    it("should be no step when it ends where it began", () => {
      const before = useDocumentStore.getState().history;

      useDocumentStore.getState().beginGesture("Move");
      useDocumentStore.getState().updateGesture(moveBy("a", 5));
      useDocumentStore.getState().updateGesture(document => document);
      useDocumentStore.getState().commitGesture();

      expect(useDocumentStore.getState().history).toBe(before);
    });

    it("should keep what could be redone when it changes nothing", () => {
      add("b");
      useDocumentStore.getState().undo();
      useDocumentStore.getState().beginGesture("Move");
      useDocumentStore.getState().commitGesture();

      expect(redoLabel(useDocumentStore.getState().history)).toBe("Add TextDraw");
    });

    it("should go on under its own label when another begins in the middle of it", () => {
      useDocumentStore.getState().beginGesture("Move");
      useDocumentStore.getState().beginGesture("Resize");
      useDocumentStore.getState().updateGesture(moveBy("a", 5));
      useDocumentStore.getState().commitGesture();

      expect(undoLabel(useDocumentStore.getState().history)).toBe("Move");
    });

    it("should neither move on nor call the updater when none is open", () => {
      const before = useDocumentStore.getState().history;
      const updater = vi.fn(moveBy("a", 5));

      useDocumentStore.getState().updateGesture(updater);
      useDocumentStore.getState().commitGesture();
      useDocumentStore.getState().cancelGesture();

      expect(updater).not.toHaveBeenCalled();
      expect(useDocumentStore.getState().history).toBe(before);
    });

    it("should select again what was selected when it began once it is canceled", () => {
      useDocumentStore.getState().select(["a"]);
      useDocumentStore.getState().beginGesture("Draw");
      useDocumentStore.getState().updateGesture(document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));
      useDocumentStore.getState().select(["a", "b"]);
      useDocumentStore.getState().cancelGesture();

      expect(useDocumentStore.getState().selection).toEqual(["a"]);
    });
  });

  describe("undoing and redoing", () => {
    it("should go back a step and forward again", () => {
      add("a");
      add("b");

      useDocumentStore.getState().undo();

      expect(present().textdraws.map(textdraw => textdraw.id)).toEqual(["a"]);
      expect(redoLabel(useDocumentStore.getState().history)).toBe("Add TextDraw");

      useDocumentStore.getState().redo();

      expect(present().textdraws.map(textdraw => textdraw.id)).toEqual(["a", "b"]);
    });

    it("should change nothing, and tell no listener, when there is nothing to undo or to redo", () => {
      const listener = vi.fn();
      const unsubscribe = useDocumentStore.subscribe(listener);

      useDocumentStore.getState().undo();
      useDocumentStore.getState().redo();
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });

    it("should select again what was selected when the step was made, whatever was selected since", () => {
      add("a");
      add("b");
      useDocumentStore.getState().select(["a"]);
      useDocumentStore.getState().change("Move", moveBy("a", 5));
      useDocumentStore.getState().select(["b"]);
      useDocumentStore.getState().undo();

      expect(useDocumentStore.getState().selection).toEqual(["a"]);
    });

    it("should bring a deleted TextDraw back selected", () => {
      add("a");
      add("b");
      useDocumentStore.getState().select(["b", "a"]);
      useDocumentStore.getState().change("Delete", document => removeTextDraws(document, ["a", "b"]));

      expect(useDocumentStore.getState().selection).toEqual([]);

      useDocumentStore.getState().undo();

      expect(useDocumentStore.getState().selection).toEqual(["b", "a"]);
    });

    it("should leave everything as it was after an undo and a redo, what was selected included", () => {
      add("a");
      add("b");
      useDocumentStore.getState().select(["a"]);
      useDocumentStore.getState().change("Move", moveBy("a", 5));
      useDocumentStore.getState().select(["b"]);
      useDocumentStore.getState().undo();
      useDocumentStore.getState().redo();

      expect(useDocumentStore.getState().selection).toEqual(["b"]);
    });

    it("should select again what a step selected when it is redone", () => {
      add("a");
      useDocumentStore.getState().select(["a"]);
      useDocumentStore.getState().change("Duplicate", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })), null, ["b"]);

      expect(useDocumentStore.getState().selection).toEqual(["b"]);

      useDocumentStore.getState().undo();

      expect(useDocumentStore.getState().selection).toEqual(["a"]);

      useDocumentStore.getState().redo();

      expect(useDocumentStore.getState().selection).toEqual(["b"]);
    });

    it("should tell a change and what it selects as one, so that nothing shows one without the other", () => {
      const listener = vi.fn();
      const unsubscribe = useDocumentStore.subscribe(listener);

      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })), null, ["b"]);
      unsubscribe();

      expect(listener).toHaveBeenCalledOnce();
    });

    it("should go back to what was selected when the first of the merged changes was made", () => {
      add("a");
      add("b");
      useDocumentStore.getState().select(["a"]);
      useDocumentStore.getState().change("Move", moveBy("a", 1), "nudge");
      useDocumentStore.getState().select(["b"]);
      useDocumentStore.getState().change("Move", moveBy("b", 1), "nudge");
      useDocumentStore.getState().undo();

      expect(useDocumentStore.getState().selection).toEqual(["a"]);

      useDocumentStore.getState().redo();

      expect(useDocumentStore.getState().selection).toEqual(["b"]);
    });

    it("should bring back what was selected around a gesture", () => {
      add("a");
      useDocumentStore.getState().select(["a"]);
      useDocumentStore.getState().beginGesture("Duplicate");
      useDocumentStore.getState().updateGesture(document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })), ["b"]);
      useDocumentStore.getState().commitGesture();

      expect(useDocumentStore.getState().selection).toEqual(["b"]);

      useDocumentStore.getState().undo();

      expect(useDocumentStore.getState().selection).toEqual(["a"]);

      useDocumentStore.getState().redo();

      expect(useDocumentStore.getState().selection).toEqual(["b"]);
    });

    it("should go back to what was selected before a gesture, not to what was in the middle of it", () => {
      add("a");
      add("b");
      useDocumentStore.getState().select(["a"]);
      useDocumentStore.getState().beginGesture("Move");
      useDocumentStore.getState().updateGesture(moveBy("a", 5));
      useDocumentStore.getState().select(["b"]);
      useDocumentStore.getState().updateGesture(moveBy("a", 6));
      useDocumentStore.getState().commitGesture();
      useDocumentStore.getState().undo();

      expect(useDocumentStore.getState().selection).toEqual(["a"]);
    });

    it("should keep the very same selection when it is the one to go back to", () => {
      add("a");
      useDocumentStore.getState().select(["a"]);
      add("b");

      const { selection } = useDocumentStore.getState();

      useDocumentStore.getState().undo();

      expect(useDocumentStore.getState().selection).toBe(selection);
    });
  });

  describe("selecting", () => {
    beforeEach(() => {
      add("a");
      add("b");
      add("c");
    });

    it("should select the TextDraws named, in the order given, in place of what was selected", () => {
      useDocumentStore.getState().select(["a"]);
      useDocumentStore.getState().select(["c", "b"]);

      expect(useDocumentStore.getState().selection).toEqual(["c", "b"]);
    });

    it("should leave out an id the document does not have, and one given twice", () => {
      useDocumentStore.getState().select(["z", "b", "b", "a"]);

      expect(useDocumentStore.getState().selection).toEqual(["b", "a"]);
    });

    it("should select nothing when given no ids", () => {
      useDocumentStore.getState().select(["a"]);
      useDocumentStore.getState().select([]);

      expect(useDocumentStore.getState().selection).toEqual([]);
    });

    it("should leave the history alone", () => {
      const { history } = useDocumentStore.getState();

      useDocumentStore.getState().select(["a"]);

      expect(useDocumentStore.getState().history).toBe(history);
    });

    it("should tell no listener when the selection does not change", () => {
      useDocumentStore.getState().select(["a", "b"]);

      const listener = vi.fn();
      const unsubscribe = useDocumentStore.subscribe(listener);

      useDocumentStore.getState().select(["a", "b"]);
      useDocumentStore.getState().select(["a", "b", "z"]);
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });

    it("should leave out of the selection a TextDraw a change removes", () => {
      useDocumentStore.getState().select(["a", "b"]);
      useDocumentStore.getState().change("Delete", document => removeTextDraws(document, ["a"]));

      expect(useDocumentStore.getState().selection).toEqual(["b"]);
    });
  });

  describe("selecting groups", () => {
    beforeEach(() => {
      useDocumentStore.getState().open(createDocument({
        name: "Bank",
        textdraws: [["a", null], ["b", "outer"], ["c", "inner"]].map(([id, group]) => createTextDraw({ id: String(id), name: String(id), group: group ?? null })),
        groups: [{ id: "outer", name: "Outer", group: null }, { id: "inner", name: "Inner", group: "outer" }],
      }));
    });

    it("should select all that is in a group with it, and let go of the group with the next selection", () => {
      const { select } = useDocumentStore.getState();

      select([], ["outer"]);

      expect(useDocumentStore.getState()).toMatchObject({ selection: ["b", "c"], selectedGroups: ["outer"] });

      select(["b"]);

      expect(useDocumentStore.getState()).toMatchObject({ selection: ["b"], selectedGroups: [] });
    });

    it("should tell a group from the TextDraws in it, though the same ones are selected", () => {
      const { select } = useDocumentStore.getState();
      const listener = vi.fn();

      select(["b", "c"]);

      const unsubscribe = useDocumentStore.subscribe(listener);

      select([], ["outer"]);
      select([], ["outer"]);
      unsubscribe();

      expect(listener).toHaveBeenCalledTimes(1);
      expect(useDocumentStore.getState().selectedGroups).toEqual(["outer"]);
    });

    it("should keep a group as one through a change that leaves it there, and let go of one that is taken apart", () => {
      const { change, select } = useDocumentStore.getState();

      select([], ["outer"]);
      change("Move", moveBy("b", 5));

      expect(useDocumentStore.getState().selectedGroups).toEqual(["outer"]);

      change("Ungroup", document => ungroupMembers(document, ["outer"]));

      expect(useDocumentStore.getState()).toMatchObject({ selection: ["b", "c"], selectedGroups: [] });
    });

    it("should select the groups a change is given with it", () => {
      useDocumentStore.getState().change("Group", document => groupMembers(document, { groups: [], textdraws: ["a", "b"] }, { id: "new", name: "New" }), null, [], ["new"]);

      expect(useDocumentStore.getState()).toMatchObject({ selection: ["a", "b"], selectedGroups: ["new"] });
    });

    it("should bring back which groups were selected with an undo, a redo and a gesture that is given up", () => {
      const { beginGesture, cancelGesture, change, redo, select, undo, updateGesture } = useDocumentStore.getState();

      select([], ["outer"]);
      change("Move", moveBy("b", 5));
      select(["a"]);
      undo();

      expect(useDocumentStore.getState()).toMatchObject({ selection: ["b", "c"], selectedGroups: ["outer"] });

      redo();

      expect(useDocumentStore.getState()).toMatchObject({ selection: ["a"], selectedGroups: [] });

      select([], ["inner"]);
      beginGesture("Move");
      updateGesture(moveBy("c", 5), ["c"], []);

      expect(useDocumentStore.getState().selectedGroups).toEqual([]);

      cancelGesture();

      expect(useDocumentStore.getState()).toMatchObject({ selection: ["c"], selectedGroups: ["inner"] });
    });
  });

  describe("amending the document", () => {
    it("should take another in the place of the one there is, as no step, and leave what is selected", () => {
      add("a");
      useDocumentStore.getState().select(["a"]);

      const { history: { past } } = useDocumentStore.getState();
      const amended = { ...present(), name: "Bank" };

      useDocumentStore.getState().amend(amended);

      expect(present()).toBe(amended);
      expect(useDocumentStore.getState().history.past).toBe(past);
      expect(useDocumentStore.getState().selection).toEqual(["a"]);
    });
  });

  describe("hiding and locking", () => {
    beforeEach(() => {
      add("a");
      add("b");
    });

    it("should start with nothing hidden and nothing locked", () => {
      expect(useDocumentStore.getState().hidden.size).toBe(0);
      expect(useDocumentStore.getState().locked.size).toBe(0);
    });

    it("should hide TextDraws and show them again", () => {
      useDocumentStore.getState().setHidden(["a", "b"], true);

      expect([...useDocumentStore.getState().hidden]).toEqual(["a", "b"]);

      useDocumentStore.getState().setHidden(["a"], false);

      expect([...useDocumentStore.getState().hidden]).toEqual(["b"]);
    });

    it("should lock TextDraws and unlock them", () => {
      useDocumentStore.getState().setLocked(["b"], true);

      expect([...useDocumentStore.getState().locked]).toEqual(["b"]);

      useDocumentStore.getState().setLocked(["b"], false);

      expect(useDocumentStore.getState().locked.size).toBe(0);
    });

    it("should be no step of the history, and leave the document and the selection alone", () => {
      useDocumentStore.getState().select(["a"]);

      const { history, selection } = useDocumentStore.getState();

      useDocumentStore.getState().setHidden(["a"], true);
      useDocumentStore.getState().setLocked(["a"], true);

      expect(useDocumentStore.getState().history).toBe(history);
      expect(useDocumentStore.getState().selection).toBe(selection);
    });

    it("should tell no listener when nothing changes", () => {
      useDocumentStore.getState().setHidden(["a"], true);

      const listener = vi.fn();
      const unsubscribe = useDocumentStore.subscribe(listener);

      useDocumentStore.getState().setHidden(["a"], true);
      useDocumentStore.getState().setLocked(["a"], false);
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });

    it("should have a TextDraw hidden again when its deletion is undone", () => {
      useDocumentStore.getState().setHidden(["a"], true);
      useDocumentStore.getState().change("Delete", document => removeTextDraws(document, ["a"]));
      useDocumentStore.getState().undo();

      expect(present().textdraws.map(textdraw => textdraw.id)).toEqual(["a", "b"]);
      expect(useDocumentStore.getState().hidden.has("a")).toBe(true);
    });
  });

  describe("opening another document", () => {
    const opened = createDocument({ name: "Speedometer", textdraws: [createTextDraw({ id: "x", name: "X" }), createTextDraw({ id: "y", name: "Y" })] });

    it("should take the document as the one being edited, with nothing to undo or to redo", () => {
      add("a");
      add("b");
      useDocumentStore.getState().undo();
      useDocumentStore.getState().open(opened);

      expect(present()).toBe(opened);
      expect(canUndo(useDocumentStore.getState().history)).toBe(false);
      expect(canRedo(useDocumentStore.getState().history)).toBe(false);
    });

    it("should select nothing of it", () => {
      add("a");
      useDocumentStore.getState().select(["a"]);
      useDocumentStore.getState().open(opened);

      expect(useDocumentStore.getState().selection).toEqual([]);
    });

    it("should hide and lock what it is told, and nothing of what was", () => {
      useDocumentStore.getState().setHidden(["old"], true);
      useDocumentStore.getState().setLocked(["old"], true);
      useDocumentStore.getState().open(opened, ["x"], ["y"]);

      expect([...useDocumentStore.getState().hidden]).toEqual(["x"]);
      expect([...useDocumentStore.getState().locked]).toEqual(["y"]);

      useDocumentStore.getState().open(opened);

      expect(useDocumentStore.getState().hidden.size).toBe(0);
      expect(useDocumentStore.getState().locked.size).toBe(0);
    });

    it("should give up on a gesture that was open on the document before", () => {
      add("a");
      useDocumentStore.getState().beginGesture("Move");
      useDocumentStore.getState().open(opened);
      useDocumentStore.getState().commitGesture();

      expect(present()).toBe(opened);
      expect(useDocumentStore.getState().history.gesture).toBeNull();
    });
  });

  describe("the guides that lie over the document", () => {
    const middle = { id: "middle", axis: EAxis.X, position: 320 };

    it("should go on with whatever changes the document", () => {
      useDocumentStore.getState().change("Add guide", document => withGuides(document, [middle]));
      add("a");
      useDocumentStore.getState().change("Replace", () => createDocument({ name: "Made anew" }));

      expect(getGuides(present())).toEqual([middle]);
    });

    it("should go on through a drag, given up or not", () => {
      add("a");
      useDocumentStore.getState().change("Add guide", document => withGuides(document, [middle]));
      useDocumentStore.getState().beginGesture("Move");
      useDocumentStore.getState().updateGesture(moveBy("a", 10));

      expect(getGuides(present())).toEqual([middle]);

      useDocumentStore.getState().cancelGesture();

      expect(getGuides(present())).toEqual([middle]);
    });

    it("should be a step like any other, which one undo takes back and one redo brings back", () => {
      add("a");
      useDocumentStore.getState().change("Add guide", document => withGuides(document, [middle]));
      add("b");

      expect(undoLabel(useDocumentStore.getState().history)).toBe("Add TextDraw");

      useDocumentStore.getState().undo();

      expect(getGuides(present())).toEqual([middle]);

      useDocumentStore.getState().undo();

      expect(getGuides(present())).toEqual([]);
      expect(present().textdraws.map(textdraw => textdraw.id)).toEqual(["a"]);

      useDocumentStore.getState().redo();

      expect(getGuides(present())).toEqual([middle]);
    });

    it("should be none again where a document that was opened with none is gone back to", () => {
      const opened = createDocument({ name: "Opened" });

      useDocumentStore.getState().open(opened);
      useDocumentStore.getState().change("Add guide", document => withGuides(document, [middle]));
      useDocumentStore.getState().undo();

      expect(present()).toBe(opened);
      expect(getGuides(present())).toEqual([]);
    });
  });
});
