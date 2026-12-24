import type { IHistory, IHistoryEntry } from "../../src/types/history.type.ts";

import { describe, expect, it } from "vitest";

import { beginGesture, cancelGesture, commitGesture, updateGesture } from "../../src/helpers/gesture.helper.ts";
import { canRedo, canUndo, clearHistory, createHistory, jumpTo, record, redo, redoLabel, undo, undoLabel } from "../../src/helpers/history.helper.ts";



/**
 * @description
 * List the points of a timeline that steps without a label led to
 *
 * @param states - The states of the points, in order
 * @returns The points
 */
function unlabeled(...states: Array<string>): Array<IHistoryEntry<string>> {
  return states.map(state => ({ state, label: null }));
}

/**
 * @description
 * Create a history at a state, between the states before it and the ones undone after it
 *
 * @param past - The states before the present, the oldest first
 * @param present - The state the history is at
 * @param future - The states that were undone, the next one to redo first
 * @returns The history
 */
function historyAt(past: Array<string>, present: string, future: Array<string> = []): IHistory<string> {
  return { ...createHistory(present), past: unlabeled(...past), future: unlabeled(...future) };
}

/**
 * @description
 * Move an open gesture through states, one after the other, as a drag does
 *
 * @param history - The history the gesture is open in
 * @param states - The states the gesture goes through, in order
 * @returns The history at the last state
 */
function drag(history: IHistory<string>, ...states: Array<string>): IHistory<string> {
  return states.reduce(updateGesture, history);
}

describe("beginGesture", () => {
  it("should open a gesture that holds the history it began in and its label", () => {
    const origin = historyAt(["a"], "b", ["c"]);

    expect(beginGesture(origin, "Move").gesture).toEqual({ origin, label: "Move" });
    expect(beginGesture(origin, "Move").gesture?.origin).toBe(origin);
  });

  it("should open a gesture without a label when it is given none", () => {
    expect(beginGesture(createHistory("a")).gesture?.label).toBeNull();
    expect(beginGesture(createHistory("a"), undefined).gesture?.label).toBeNull();
    expect(beginGesture(createHistory("a"), null).gesture?.label).toBeNull();
  });

  it("should record nothing yet", () => {
    const origin = historyAt(["a"], "b", ["c"]);
    const begun = beginGesture(origin, "Move");

    expect({ ...begun, gesture: null }).toEqual(origin);
    expect(begun.present).toBe(origin.present);
  });

  it("should end a run of merged changes for as long as the gesture is open", () => {
    const run = record(createHistory("a"), "b", { mergeKey: "nudge" });
    const history = record(beginGesture(run), "c", { mergeKey: "nudge" });

    expect(history.past).toEqual(unlabeled("a", "b"));
    expect(history.present.state).toBe("c");
  });

  it("should change nothing when a gesture is already open", () => {
    const begun = beginGesture(createHistory("a"), "Move");
    const moved = updateGesture(begun, "b");

    expect(beginGesture(begun, "Resize")).toBe(begun);
    expect(beginGesture(moved, "Resize")).toBe(moved);
  });

  it("should leave the history it is given as it was", () => {
    const origin = historyAt(["a"], "b", ["c"]);

    beginGesture(origin, "Move");

    expect(origin).toEqual(historyAt(["a"], "b", ["c"]));
  });
});

describe("updateGesture", () => {
  it("should add the step of the gesture at its first change, under the label of the gesture", () => {
    const begun = beginGesture(historyAt(["a"], "b"), "Move");
    const moved = updateGesture(begun, "c");

    expect(moved).toEqual({ ...historyAt(["a", "b"], "c"), present: { state: "c", label: "Move" }, gesture: begun.gesture });
  });

  it("should put every later change into that one step", () => {
    const begun = beginGesture(historyAt(["a"], "b"), "Move");
    const moved = drag(begun, "c", "d", "e");

    expect(moved).toEqual({ ...historyAt(["a", "b"], "e"), present: { state: "e", label: "Move" }, gesture: begun.gesture });
  });

  it("should keep the gesture open, with the history it began in", () => {
    const origin = historyAt(["a"], "b");
    const moved = drag(beginGesture(origin, "Move"), "c", "d");

    expect(moved.gesture).toEqual({ origin, label: "Move" });
    expect(moved.gesture?.origin).toBe(origin);
  });

  it("should leave the past alone after the first change", () => {
    const first = updateGesture(beginGesture(historyAt(["a"], "b")), "c");
    const second = updateGesture(first, "d");

    expect(second.past).toBe(first.past);
  });

  it("should keep the new state by reference", () => {
    const state = { name: "Speedometer" };
    const moved = updateGesture(beginGesture(createHistory({ name: "Untitled" })), state);

    expect(moved.present.state).toBe(state);
    expect(updateGesture(moved, { name: "Speedometer" }).present.state).not.toBe(state);
  });

  it("should forget what was undone at its first change, as a recorded state does", () => {
    const moved = updateGesture(beginGesture(historyAt(["a"], "b", ["c", "d"])), "e");

    expect(moved.future).toEqual([]);
    expect(canRedo(moved)).toBe(false);
  });

  it("should drop the oldest step beyond the limit, once for the whole gesture", () => {
    const full = record(record(createHistory("a", 2), "b"), "c");
    const moved = drag(beginGesture(full), "d", "e", "f");

    expect(moved.past).toEqual(unlabeled("b", "c"));
    expect(moved.present.state).toBe("f");
  });

  it("should keep only the present when the limit keeps no step", () => {
    const moved = drag(beginGesture(createHistory("a", 0)), "b", "c");

    expect(moved.past).toEqual([]);
    expect(moved.present.state).toBe("c");
  });

  it("should take the step away while the gesture is back at the very state it began at", () => {
    const begun = beginGesture(historyAt(["a"], "b", ["c"]), "Move");
    const back = drag(begun, "d", "e", "b");

    expect(back).toEqual(begun);
    expect(back.present).toBe(begun.present);
  });

  it("should keep a run of merged changes ended while the gesture is back at the state it began at", () => {
    const run = record(createHistory("a"), "b", { mergeKey: "nudge" });
    const history = record(drag(beginGesture(run), "c", "b"), "d", { mergeKey: "nudge" });

    expect(history.past).toEqual(unlabeled("a", "b"));
    expect(history.present.state).toBe("d");
    expect(history.gesture).toBeNull();
  });

  it("should add the step again when the gesture leaves the state it began at once more", () => {
    const begun = beginGesture(historyAt(["a"], "b", ["c"]), "Move");
    const moved = drag(begun, "d", "b", "e", "f");

    expect(moved).toEqual({ ...historyAt(["a", "b"], "f"), present: { state: "f", label: "Move" }, gesture: begun.gesture });
  });

  it("should change nothing when no gesture is open", () => {
    const history = historyAt(["a"], "b");

    expect(updateGesture(history, "c")).toBe(history);
  });

  it("should change nothing when the state is the present one", () => {
    const begun = beginGesture(historyAt(["a"], "b"));
    const moved = updateGesture(begun, "c");

    expect(updateGesture(begun, "b")).toBe(begun);
    expect(updateGesture(moved, "c")).toBe(moved);
  });

  it("should know a state that is not a number for the one it is at and for the one it began at, though it equals nothing", () => {
    const begun = beginGesture(createHistory(Number.NaN));
    const moved = updateGesture(begun, 1);

    expect(updateGesture(begun, Number.NaN)).toBe(begun);
    expect(updateGesture(moved, Number.NaN)).toEqual(begun);
    expect(updateGesture(moved, Number.NaN).present).toBe(begun.present);
  });

  it("should leave the history it is given as it was", () => {
    const origin = historyAt(["a"], "b", ["c"]);
    const begun = beginGesture(origin, "Move");
    const moved = updateGesture(begun, "d");

    updateGesture(moved, "e");

    expect(origin).toEqual(historyAt(["a"], "b", ["c"]));
    expect(begun).toEqual({ ...origin, gesture: { origin, label: "Move" } });
    expect(moved.present).toEqual({ state: "d", label: "Move" });
  });
});

describe("commitGesture", () => {
  it("should keep what the gesture changed as one step, and close the gesture", () => {
    const committed = commitGesture(drag(beginGesture(historyAt(["a"], "b"), "Move"), "c", "d", "e"));

    expect(committed).toEqual({ ...historyAt(["a", "b"], "e"), present: { state: "e", label: "Move" } });
  });

  it("should make a single step of hundreds of changes, which one undo takes back", () => {
    const states = Array.from({ length: 500 }, (_, index) => `${index}`);
    const committed = commitGesture(drag(beginGesture(historyAt(["a"], "b"), "Move"), ...states));

    expect(committed.past).toEqual(unlabeled("a", "b"));
    expect(undoLabel(committed)).toBe("Move");
    expect(undo(committed).present.state).toBe("b");
    expect(redo(undo(committed)).present.state).toBe("499");
  });

  it("should be no step at all when the gesture ends at the very state it began at", () => {
    const origin = historyAt(["a"], "b", ["c"]);

    expect(commitGesture(drag(beginGesture(origin, "Move"), "d", "e", "b"))).toBe(origin);
  });

  it("should be no step at all when the gesture changed nothing", () => {
    const origin = historyAt(["a"], "b", ["c"]);

    expect(commitGesture(beginGesture(origin, "Move"))).toBe(origin);
  });

  it("should be no step at all when the gesture began and ends at a state that is not a number, though it equals nothing", () => {
    const origin = createHistory(Number.NaN);
    const back = updateGesture(updateGesture(beginGesture(origin), 1), Number.NaN);

    expect(commitGesture(beginGesture(origin))).toBe(origin);
    expect(commitGesture(back)).toBe(origin);
  });

  it("should tell the state it ends at from the one it began at by identity when it is given no equality", () => {
    const origin = createHistory({ x: 1 });
    const committed = commitGesture(updateGesture(updateGesture(beginGesture(origin), { x: 2 }), { x: 1 }));

    expect(committed.past).toEqual([{ state: { x: 1 }, label: null }]);
    expect(committed.gesture).toBeNull();
  });

  it("should be no step at all when the gesture ends where it began by the equality it is given", () => {
    const origin = record(createHistory({ x: 0 }), { x: 1 });
    const moved = updateGesture(updateGesture(beginGesture(undo(origin)), { x: 2 }), { x: 0 });

    expect(commitGesture(moved, (before, after) => before.x === after.x)).toBe(moved.gesture?.origin);
    expect(canRedo(commitGesture(moved, (before, after) => before.x === after.x))).toBe(true);
  });

  it("should keep the step when the gesture ends elsewhere by the equality it is given", () => {
    const moved = updateGesture(beginGesture(createHistory({ x: 0 }), "Move"), { x: 2 });
    const committed = commitGesture(moved, (before, after) => before.x === after.x);

    expect(committed).toEqual({ ...moved, gesture: null });
  });

  it("should give the equality the state the gesture began at, then the one it ends at", () => {
    const pairs: Array<[string, string]> = [];

    commitGesture(drag(beginGesture(historyAt(["a"], "b")), "c", "d"), (before, after) => {
      pairs.push([before, after]);

      return false;
    });

    expect(pairs).toEqual([["b", "d"]]);
  });

  it("should let a run of merged changes go on after a gesture that was no step", () => {
    const run = record(createHistory("a"), "b", { mergeKey: "nudge" });
    const history = record(commitGesture(drag(beginGesture(run), "c", "b")), "d", { mergeKey: "nudge" });

    expect(history.past).toEqual(unlabeled("a"));
    expect(history.present.state).toBe("d");
  });

  it("should not let a recorded change merge into the step of the gesture", () => {
    const run = record(createHistory("a"), "b", { mergeKey: "nudge" });
    const history = record(commitGesture(drag(beginGesture(run), "c")), "d", { mergeKey: "nudge" });

    expect(history.past).toEqual(unlabeled("a", "b", "c"));
    expect(history.present.state).toBe("d");
  });

  it("should change nothing when no gesture is open", () => {
    const history = historyAt(["a"], "b");
    const committed = commitGesture(drag(beginGesture(history), "c"));

    expect(commitGesture(history)).toBe(history);
    expect(commitGesture(committed)).toBe(committed);
  });

  it("should leave the history it is given as it was", () => {
    const moved = drag(beginGesture(historyAt(["a"], "b"), "Move"), "c");
    const copy = { ...moved };

    commitGesture(moved);

    expect(moved).toEqual(copy);
    expect(moved.gesture).not.toBeNull();
  });
});

describe("cancelGesture", () => {
  it("should go back to the very history the gesture began in", () => {
    const origin = historyAt(["a"], "b", ["c"]);

    expect(cancelGesture(drag(beginGesture(origin, "Move"), "d", "e"))).toBe(origin);
    expect(cancelGesture(beginGesture(origin, "Move"))).toBe(origin);
  });

  it("should bring back what the gesture made the history forget", () => {
    const full = undo(record(record(createHistory("a", 2), "b"), "c"));
    const moved = drag(beginGesture(full), "d", "e");
    const canceled = cancelGesture(moved);

    expect(moved.future).toEqual([]);
    expect(canceled.past).toEqual(unlabeled("a"));
    expect(canceled.present.state).toBe("b");
    expect(canceled.future).toEqual(unlabeled("c"));
  });

  it("should let a run of merged changes go on", () => {
    const run = record(createHistory("a"), "b", { mergeKey: "nudge" });
    const history = record(cancelGesture(drag(beginGesture(run), "c")), "d", { mergeKey: "nudge" });

    expect(history.past).toEqual(unlabeled("a"));
    expect(history.present.state).toBe("d");
  });

  it("should change nothing when no gesture is open", () => {
    const history = historyAt(["a"], "b");
    const canceled = cancelGesture(drag(beginGesture(history), "c"));

    expect(cancelGesture(history)).toBe(history);
    expect(cancelGesture(canceled)).toBe(canceled);
  });

  it("should leave the history it is given as it was", () => {
    const moved = drag(beginGesture(historyAt(["a"], "b"), "Move"), "c");
    const copy = { ...moved };

    cancelGesture(moved);

    expect(moved).toEqual(copy);
  });
});

describe("an open gesture", () => {
  it("should leave what there is to undo and redo as it was, before its first change", () => {
    const origin = undo(record(record(createHistory("a"), "b", { label: "Resize" }), "c", { label: "Delete" }));
    const begun = beginGesture(origin, "Move");

    expect(undoLabel(begun)).toBe("Resize");
    expect(redoLabel(begun)).toBe("Delete");
    expect(canUndo(beginGesture(createHistory("a"), "Move"))).toBe(false);
    expect(canRedo(beginGesture(createHistory("a"), "Move"))).toBe(false);
  });

  it("should have its step to undo, and nothing to redo, from its first change on", () => {
    const moved = drag(beginGesture(historyAt([], "a", ["b"]), "Move"), "c");

    expect(canUndo(moved)).toBe(true);
    expect(undoLabel(moved)).toBe("Move");
    expect(canRedo(moved)).toBe(false);
    expect(redoLabel(moved)).toBeNull();
  });

  it("should end at an undo, which goes back to where it began and keeps how far it got to redo", () => {
    const origin = historyAt(["a"], "b");
    const undone = undo(drag(beginGesture(origin, "Move"), "c", "d"));

    expect(undone).toEqual({ ...origin, future: [{ state: "d", label: "Move" }] });
    expect(undone.present).toBe(origin.present);
    expect(redoLabel(undone)).toBe("Move");
    expect(redo(undone).present.state).toBe("d");
  });

  it("should end at an undo that takes back the step before it, when it has changed nothing yet", () => {
    const undone = undo(beginGesture(historyAt(["a"], "b"), "Move"));

    expect(undone).toEqual(historyAt([], "a", ["b"]));
  });

  it("should go on when there is nothing to undo", () => {
    const begun = beginGesture(createHistory("a"), "Move");

    expect(undo(begun)).toBe(begun);
    expect(updateGesture(undo(begun), "b").present).toEqual({ state: "b", label: "Move" });
  });

  it("should go on at a redo once it has changed something, since nothing is left to redo", () => {
    const moved = drag(beginGesture(historyAt(["a"], "b", ["c"]), "Move"), "d");

    expect(redo(moved)).toBe(moved);
  });

  it("should end at a redo when it has changed nothing yet", () => {
    const redone = redo(beginGesture(historyAt(["a"], "b", ["c"]), "Move"));

    expect(redone).toEqual(historyAt(["a", "b"], "c"));
  });

  it("should end at a recorded state, which is a step of its own after the step of the gesture", () => {
    const recorded = record(drag(beginGesture(historyAt(["a"], "b"), "Move"), "c", "d"), "e", { label: "Delete" });

    expect(recorded).toEqual({
      ...createHistory("e"),
      past: [...unlabeled("a", "b"), { state: "d", label: "Move" }],
      present: { state: "e", label: "Delete" },
    });
  });

  it("should end at a recorded state when it has changed nothing yet", () => {
    const recorded = record(beginGesture(historyAt(["a"], "b"), "Move"), "c", { label: "Delete" });

    expect(recorded).toEqual({ ...historyAt(["a", "b"], "c"), present: { state: "c", label: "Delete" } });
  });

  it("should go on when the state recorded is the present one", () => {
    const moved = drag(beginGesture(historyAt(["a"], "b"), "Move"), "c");

    expect(record(moved, "c", { label: "Delete" })).toBe(moved);
  });

  it("should end at a jump, which keeps the step of the gesture on the timeline", () => {
    const jumped = jumpTo(drag(beginGesture(historyAt(["a"], "b"), "Move"), "c"), 0);

    expect(jumped).toEqual({ ...historyAt([], "a", ["b"]), future: [...unlabeled("b"), { state: "c", label: "Move" }] });
  });

  it("should end when the history is cleared, at the state it got to", () => {
    const cleared = clearHistory(drag(beginGesture(historyAt(["a"], "b"), "Move"), "c"));

    expect(cleared).toEqual({ ...createHistory("c"), present: { state: "c", label: "Move" } });
  });

  it("should go on when the history is cleared and has nothing to forget", () => {
    const begun = beginGesture(createHistory("a"), "Move");

    expect(clearHistory(begun)).toBe(begun);
  });

  it("should take no more changes once it has ended, and have nothing left to commit or cancel", () => {
    const undone = undo(drag(beginGesture(historyAt(["a"], "b"), "Move"), "c"));

    expect(updateGesture(undone, "d")).toBe(undone);
    expect(commitGesture(undone)).toBe(undone);
    expect(cancelGesture(undone)).toBe(undone);
  });

  it("should give way to a new gesture once it has ended", () => {
    const committed = commitGesture(drag(beginGesture(historyAt(["a"], "b"), "Move"), "c"));
    const resized = commitGesture(drag(beginGesture(committed, "Resize"), "d"));

    expect(resized.past).toEqual([...unlabeled("a", "b"), { state: "c", label: "Move" }]);
    expect(resized.present).toEqual({ state: "d", label: "Resize" });
  });
});
