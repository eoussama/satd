import type { IHistory, IHistoryEntry, IHistoryGesture, IRecordOptions } from "../src/index.ts";

import { isObject } from "@eoussama/core";
import { describe, expect, it } from "vitest";

import * as history from "../src/index.ts";



/**
 * @description
 * A stand-in for the editor's document: boxes on a line, in a list that a change never touches but makes anew
 */
type TBoxes = ReadonlyArray<{ readonly id: string; readonly x: number }>;

/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * Freeze a value and everything it holds, so that changing any of it throws
 *
 * @param value - The value to freeze
 * @returns The same value, frozen
 */
function freeze<T>(value: T): T {
  if (isObject(value) || Array.isArray(value)) {
    Object.values(value).forEach(freeze);
  }

  return Object.freeze(value);
}

/**
 * @description
 * Move a box, in a new list that shares every other box with the list it is given
 *
 * @param boxes - The boxes
 * @param id - The id of the box to move
 * @param x - Where the box goes
 * @returns The boxes, with the one moved
 */
function moveBox(boxes: TBoxes, id: string, x: number): TBoxes {
  return boxes.map(box => (box.id === id ? { ...box, x } : box));
}

describe("the history", () => {
  it("should export its constant and helpers, and nothing else", () => {
    expect(Object.keys(history).sort()).toEqual([
      "DEFAULT_HISTORY_LIMIT",
      "beginGesture",
      "canRedo",
      "canUndo",
      "cancelGesture",
      "clearHistory",
      "commitGesture",
      "createHistory",
      "jumpTo",
      "record",
      "redo",
      "redoLabel",
      "undo",
      "undoLabel",
      "updateGesture",
    ]);
  });

  it("should export its types", () => {
    expectType<IHistory<TBoxes>>();
    expectType<IHistoryEntry<TBoxes>>();
    expectType<IHistoryGesture<TBoxes>>();
    expectType<IRecordOptions>();
  });

  it("should make one step of a drag and one of a run of nudges, and undo and redo each in one go", () => {
    const start: TBoxes = [{ id: "a", x: 0 }, { id: "b", x: 10 }];
    const positions = Array.from({ length: 300 }, (_, index) => index + 1);
    const dragged = history.commitGesture(positions.reduce(
      (session, x) => history.updateGesture(session, moveBox(session.present.state, "a", x)),
      history.beginGesture(history.createHistory(start), "Move"),
    ));
    const nudged = [11, 12, 13].reduce(
      (session, x) => history.record(session, moveBox(session.present.state, "b", x), { label: "Nudge", mergeKey: "nudge" }),
      dragged,
    );

    expect(nudged.past).toHaveLength(2);
    expect(nudged.present.state).toEqual([{ id: "a", x: 300 }, { id: "b", x: 13 }]);
    expect(history.undoLabel(nudged)).toBe("Nudge");

    const undone = history.undo(nudged);

    expect(undone.present.state).toEqual([{ id: "a", x: 300 }, { id: "b", x: 10 }]);
    expect(history.undoLabel(undone)).toBe("Move");
    expect(history.redoLabel(undone)).toBe("Nudge");
    expect(history.undo(undone).present.state).toBe(start);
    expect(history.canUndo(history.undo(undone))).toBe(false);
    expect(history.redo(undone)).toEqual({ ...nudged, mergeKey: null });
    expect(history.jumpTo(history.undo(undone), 2)).toEqual({ ...nudged, mergeKey: null });
  });

  it("should hold each state by reference, so that its points share whatever the states share", () => {
    const start: TBoxes = [{ id: "a", x: 0 }, { id: "b", x: 10 }];
    const moved = history.record(history.createHistory(start), moveBox(start, "a", 5), { label: "Move" });

    expect(moved.past[0]?.state).toBe(start);
    expect(moved.present.state[1]).toBe(start[1]);
    expect(moved.present.state[0]).not.toBe(start[0]);
  });

  it("should be back at the very history a gesture began in when the gesture is cancelled or ends where it began", () => {
    const start: TBoxes = [{ id: "a", x: 0 }];
    const session = history.undo(history.record(history.createHistory(start), moveBox(start, "a", 5), { label: "Move" }));
    const dragged = history.updateGesture(history.beginGesture(session, "Move"), moveBox(start, "a", 9));
    const back = history.updateGesture(dragged, moveBox(start, "a", 0));

    expect(history.canRedo(dragged)).toBe(false);
    expect(history.cancelGesture(dragged)).toBe(session);
    expect(history.commitGesture(back, (before, after) => before[0]?.x === after[0]?.x)).toBe(session);
    expect(history.commitGesture(back).past).toHaveLength(1);
  });

  it("should change nothing of what it is given", () => {
    const options = freeze({ label: "Nudge", mergeKey: "nudge" });
    const start = freeze(history.createHistory<TBoxes>(freeze([{ id: "a", x: 0 }]), 2));
    const recorded = freeze(history.record(start, freeze(moveBox(start.present.state, "a", 1)), options));
    const merged = freeze(history.record(recorded, freeze(moveBox(start.present.state, "a", 2)), options));
    const added = freeze(history.record(merged, freeze(moveBox(start.present.state, "a", 3))));
    const undone = freeze(history.undo(added));
    const begun = freeze(history.beginGesture(undone, "Move"));
    const moved = freeze(history.updateGesture(begun, freeze(moveBox(start.present.state, "a", 4))));
    const movedOn = freeze(history.updateGesture(moved, freeze(moveBox(start.present.state, "a", 5))));

    expect(history.redo(undone)).toEqual({ ...added, mergeKey: null });
    expect(history.jumpTo(added, 0).present).toBe(start.present);
    expect(history.clearHistory(added).present).toBe(added.present);
    expect(history.updateGesture(movedOn, undone.present.state)).toEqual(begun);
    expect(history.commitGesture(movedOn).present.state).toEqual([{ id: "a", x: 5 }]);
    expect(history.cancelGesture(movedOn)).toBe(undone);
    expect(history.undo(movedOn).present).toBe(undone.present);
    expect(history.record(movedOn, start.present.state).past).toHaveLength(2);
    expect(history.undoLabel(movedOn)).toBe("Move");
    expect(history.redoLabel(undone)).toBeNull();
    expect(history.canUndo(movedOn)).toBe(true);
    expect(history.canRedo(movedOn)).toBe(false);
  });
});
