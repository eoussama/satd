import type { IHistory, IHistoryEntry } from "../../src/types/history.type.ts";
import type { IRecordOptions } from "../../src/types/record.type.ts";

import { describe, expect, it } from "vitest";

import { DEFAULT_HISTORY_LIMIT } from "../../src/consts/history.const.ts";
import { canRedo, canUndo, clearHistory, createHistory, jumpTo, record, redo, redoLabel, undo, undoLabel } from "../../src/helpers/history.helper.ts";



/**
 * @description
 * What a nudge with an arrow key is recorded with, so that the nudges of one run are one step
 */
const NUDGE: IRecordOptions = { label: "Nudge", mergeKey: "nudge" };

/**
 * @description
 * What a letter typed in a field is recorded with, so that the letters of one run are one step
 */
const TYPING: IRecordOptions = { label: "Type", mergeKey: "typing" };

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

describe("createHistory", () => {
  it("should start at the state it is given, with nothing before or after it", () => {
    expect(createHistory("a")).toEqual({
      past: [],
      present: { state: "a", label: null },
      future: [],
      limit: DEFAULT_HISTORY_LIMIT,
      mergeKey: null,
      gesture: null,
    });
  });

  it("should keep the state it is given by reference", () => {
    const state = { name: "Speedometer" };

    expect(createHistory(state).present.state).toBe(state);
  });

  it("should take any value for a state, null and undefined included", () => {
    expect(createHistory(null).present.state).toBeNull();
    expect(createHistory(undefined).present.state).toBeUndefined();
  });

  it("should keep the limit it is given", () => {
    expect(createHistory("a", 3).limit).toBe(3);
    expect(createHistory("a", 0).limit).toBe(0);
    expect(createHistory("a", Infinity).limit).toBe(Infinity);
  });

  it("should drop a fraction of a step from the limit", () => {
    expect(createHistory("a", 2.9).limit).toBe(2);
  });

  it("should keep no step when the limit is below 0 or is not a number", () => {
    expect(createHistory("a", -1).limit).toBe(0);
    expect(createHistory("a", -Infinity).limit).toBe(0);
    expect(createHistory("a", Number.NaN).limit).toBe(0);
  });

  it("should take a limit of negative zero for zero", () => {
    expect(createHistory("a", -0).limit).toBe(0);
  });
});

describe("record", () => {
  it("should put the new state after the present, which it keeps to go back to", () => {
    const history = record(createHistory("a"), "b");

    expect(history).toEqual(historyAt(["a"], "b"));
  });

  it("should keep the states in the order they were recorded", () => {
    const history = record(record(record(createHistory("a"), "b"), "c"), "d");

    expect(history).toEqual(historyAt(["a", "b", "c"], "d"));
  });

  it("should keep the new state by reference", () => {
    const state = { name: "Speedometer" };

    expect(record(createHistory({ name: "Untitled" }), state).present.state).toBe(state);
  });

  it("should call the step what it is told to", () => {
    const history = record(record(createHistory("a"), "b", { label: "Move" }), "c", { label: "Resize" });

    expect(history.past).toEqual([{ state: "a", label: null }, { state: "b", label: "Move" }]);
    expect(history.present).toEqual({ state: "c", label: "Resize" });
  });

  it("should leave a step it is told no label for without one", () => {
    expect(record(createHistory("a"), "b").present.label).toBeNull();
    expect(record(createHistory("a"), "b", {}).present.label).toBeNull();
    expect(record(createHistory("a"), "b", { label: undefined }).present.label).toBeNull();
    expect(record(createHistory("a"), "b", { label: null }).present.label).toBeNull();
  });

  it("should forget what was undone", () => {
    expect(record(historyAt(["a"], "b", ["c", "d"]), "e")).toEqual(historyAt(["a", "b"], "e"));
  });

  it("should change nothing when the state is the present one", () => {
    const history = historyAt(["a"], "b", ["c"]);

    expect(record(history, "b", { label: "Move" })).toBe(history);
  });

  it("should tell states apart by identity, not by what they hold", () => {
    const history = record(createHistory({ x: 1 }), { x: 1 });

    expect(history.past).toHaveLength(1);
  });

  it("should take a state of null or undefined as any other", () => {
    const history = record(record(createHistory<string | null | undefined>("a"), null), undefined);

    expect(history.past.map(entry => entry.state)).toEqual(["a", null]);
    expect(history.present.state).toBeUndefined();
    expect(record(history, undefined)).toBe(history);
  });

  it("should know a state that is not a number for the present one, though it equals nothing", () => {
    const history = createHistory(Number.NaN);

    expect(record(history, Number.NaN)).toBe(history);
    expect(record(history, 1).past).toHaveLength(1);
  });

  it("should drop no step while the history holds no more than its limit", () => {
    const history = record(record(record(createHistory("a", 4), "b"), "c"), "d");

    expect(history.past).toEqual(unlabeled("a", "b", "c"));
    expect(record(history, "e").past).toEqual(unlabeled("a", "b", "c", "d"));
  });

  it("should drop the oldest step beyond the limit, and never the present", () => {
    const full = record(record(createHistory("a", 2), "b"), "c");

    expect(full.past).toEqual(unlabeled("a", "b"));
    expect(record(full, "d")).toEqual({ ...historyAt(["b", "c"], "d"), limit: 2 });
    expect(record(record(full, "d"), "e")).toEqual({ ...historyAt(["c", "d"], "e"), limit: 2 });
  });

  it("should keep only the present when the limit keeps no step", () => {
    const history = record(record(createHistory("a", 0), "b"), "c");

    expect(history).toEqual({ ...historyAt([], "c"), limit: 0 });
  });

  it("should keep every step when the limit is Infinity", () => {
    const states = Array.from({ length: 500 }, (_, index) => `${index}`);
    const history = states.reduce((timeline, state) => record(timeline, state), createHistory("start", Infinity));

    expect(history.past).toHaveLength(500);
    expect(history.past[0]?.state).toBe("start");
  });

  it("should make one step of the changes recorded under one key, one right after the other", () => {
    const history = record(record(record(createHistory("a"), "b", NUDGE), "c", NUDGE), "d", NUDGE);

    expect(history).toEqual({ ...createHistory("a"), past: unlabeled("a"), present: { state: "d", label: "Nudge" }, mergeKey: "nudge" });
    expect(undo(history).present.state).toBe("a");
  });

  it("should call a merged step what its last change is called", () => {
    const first = record(createHistory("a"), "b", { label: "Type b", mergeKey: "typing" });
    const second = record(first, "c", { label: "Type c", mergeKey: "typing" });

    expect(second.present).toEqual({ state: "c", label: "Type c" });
    expect(record(second, "d", { mergeKey: "typing" }).present).toEqual({ state: "d", label: null });
  });

  it("should not merge the first change under a key into the step before it", () => {
    const history = record(record(createHistory("a"), "b"), "c", NUDGE);

    expect(history.past).toEqual(unlabeled("a", "b"));
    expect(history.present).toEqual({ state: "c", label: "Nudge" });
  });

  it("should start a new step under another key", () => {
    const history = record(record(record(createHistory("a"), "b", NUDGE), "c", TYPING), "d", TYPING);

    expect(history.past).toEqual([{ state: "a", label: null }, { state: "b", label: "Nudge" }]);
    expect(history.present).toEqual({ state: "d", label: "Type" });
  });

  it("should start a new step without a key, and after a change recorded without one", () => {
    const history = record(record(record(createHistory("a"), "b", NUDGE), "c"), "d", NUDGE);

    expect(history.past.map(entry => entry.state)).toEqual(["a", "b", "c"]);
    expect(history.present.state).toBe("d");
  });

  it("should take a key of null or undefined for no key", () => {
    const withNull = record(record(createHistory("a"), "b", { mergeKey: null }), "c", { mergeKey: null });
    const withUndefined = record(record(createHistory("a"), "b", { mergeKey: undefined }), "c", { mergeKey: undefined });

    expect(withNull).toEqual(historyAt(["a", "b"], "c"));
    expect(withUndefined).toEqual(historyAt(["a", "b"], "c"));
  });

  it("should take an empty key for a key", () => {
    const history = record(record(createHistory("a"), "b", { mergeKey: "" }), "c", { mergeKey: "" });

    expect(history.past).toEqual(unlabeled("a"));
    expect(history.present.state).toBe("c");
  });

  it("should drop no step when it merges at the limit", () => {
    const history = record(record(record(createHistory("a", 1), "b"), "c", NUDGE), "d", NUDGE);

    expect(history.past).toEqual(unlabeled("b"));
    expect(history.present.state).toBe("d");
  });

  it("should leave a run of merged changes open when it is given the present state again", () => {
    const run = record(createHistory("a"), "b", NUDGE);

    expect(record(run, "b", TYPING)).toBe(run);
    expect(record(record(run, "b"), "c", NUDGE).past).toEqual(unlabeled("a"));
  });

  it("should leave the history it is given as it was", () => {
    const history = historyAt(["a"], "b", ["c"]);
    const run = record(createHistory("a"), "b", NUDGE);

    record(history, "d", { label: "Move" });
    record(run, "c", NUDGE);

    expect(history).toEqual(historyAt(["a"], "b", ["c"]));
    expect(run).toEqual({ ...createHistory("a"), past: unlabeled("a"), present: { state: "b", label: "Nudge" }, mergeKey: "nudge" });
  });
});

describe("jumpTo", () => {
  it("should go back to a point of the past, keeping what it passes to redo", () => {
    expect(jumpTo(historyAt(["a", "b", "c"], "d"), 1)).toEqual(historyAt(["a"], "b", ["c", "d"]));
  });

  it("should go forward to a point of the future, keeping what it passes to undo", () => {
    expect(jumpTo(historyAt(["a"], "b", ["c", "d", "e"]), 3)).toEqual(historyAt(["a", "b", "c"], "d", ["e"]));
  });

  it("should reach both ends of the timeline", () => {
    const history = historyAt(["a", "b"], "c", ["d", "e"]);

    expect(jumpTo(history, 0)).toEqual(historyAt([], "a", ["b", "c", "d", "e"]));
    expect(jumpTo(history, 4)).toEqual(historyAt(["a", "b", "c", "d"], "e"));
  });

  it("should keep each label with the state its step led to", () => {
    const history = record(record(createHistory("a"), "b", { label: "Move" }), "c", { label: "Resize" });

    expect(jumpTo(history, 0)).toEqual({
      ...createHistory("a"),
      future: [{ state: "b", label: "Move" }, { state: "c", label: "Resize" }],
    });
  });

  it("should end a run of merged changes, so that the same key starts a new step", () => {
    const run = record(record(createHistory("a"), "b"), "c", NUDGE);
    const history = record(jumpTo(jumpTo(run, 0), 2), "d", NUDGE);

    expect(history.past.map(entry => entry.state)).toEqual(["a", "b", "c"]);
    expect(history.present.state).toBe("d");
  });

  it("should change nothing when the history is already at the point", () => {
    const history = historyAt(["a", "b"], "c", ["d"]);
    const run = record(createHistory("a"), "b", NUDGE);

    expect(jumpTo(history, 2)).toBe(history);
    expect(jumpTo(run, 1)).toBe(run);
  });

  it("should change nothing when the timeline has no such point", () => {
    const history = historyAt(["a", "b"], "c", ["d"]);

    expect(jumpTo(history, -1)).toBe(history);
    expect(jumpTo(history, 4)).toBe(history);
    expect(jumpTo(history, 0.5)).toBe(history);
    expect(jumpTo(history, Infinity)).toBe(history);
    expect(jumpTo(history, Number.NaN)).toBe(history);
  });

  it("should leave the history it is given as it was", () => {
    const history = historyAt(["a", "b"], "c", ["d"]);

    jumpTo(history, 0);

    expect(history).toEqual(historyAt(["a", "b"], "c", ["d"]));
  });
});

describe("undo", () => {
  it("should go back to the point before the present, and keep the present to redo", () => {
    expect(undo(historyAt(["a", "b"], "c"))).toEqual(historyAt(["a"], "b", ["c"]));
  });

  it("should undo the steps one at a time, the last one first", () => {
    const history = undo(undo(historyAt(["a", "b"], "c", ["d"])));

    expect(history).toEqual(historyAt([], "a", ["b", "c", "d"]));
  });

  it("should take back in one go the changes that were merged into one step", () => {
    const run = record(record(record(createHistory("a"), "b"), "c", NUDGE), "d", NUDGE);

    expect(undo(run).present.state).toBe("b");
  });

  it("should end a run of merged changes, so that the same key starts a new step", () => {
    const run = record(record(createHistory("a"), "b"), "c", NUDGE);
    const history = record(undo(run), "d", NUDGE);

    expect(history.past).toEqual(unlabeled("a", "b"));
    expect(history.present).toEqual({ state: "d", label: "Nudge" });
  });

  it("should change nothing when there is nothing to undo", () => {
    const history = historyAt([], "a", ["b"]);

    expect(undo(history)).toBe(history);
  });

  it("should leave the history it is given as it was", () => {
    const history = historyAt(["a"], "b", ["c"]);

    undo(history);

    expect(history).toEqual(historyAt(["a"], "b", ["c"]));
  });
});

describe("redo", () => {
  it("should go forward to the point after the present, and keep the present to undo", () => {
    expect(redo(historyAt(["a"], "b", ["c", "d"]))).toEqual(historyAt(["a", "b"], "c", ["d"]));
  });

  it("should redo the steps one at a time, the one undone last first", () => {
    const history = redo(redo(historyAt(["a"], "b", ["c", "d"])));

    expect(history).toEqual(historyAt(["a", "b", "c"], "d"));
  });

  it("should bring back what an undo took away, label included", () => {
    const history = record(record(createHistory("a"), "b", { label: "Move" }), "c", { label: "Resize" });

    expect(redo(undo(history))).toEqual(history);
    expect(redo(redo(undo(undo(history))))).toEqual(history);
  });

  it("should not open again the run of merged changes that an undo ended", () => {
    const run = record(record(createHistory("a"), "b", NUDGE), "c", NUDGE);
    const history = record(redo(undo(run)), "d", NUDGE);

    expect(history.past).toEqual([{ state: "a", label: null }, { state: "c", label: "Nudge" }]);
    expect(history.present).toEqual({ state: "d", label: "Nudge" });
  });

  it("should change nothing when there is nothing to redo", () => {
    const history = historyAt(["a"], "b");
    const run = record(createHistory("a"), "b", NUDGE);

    expect(redo(history)).toBe(history);
    expect(redo(run)).toBe(run);
  });

  it("should have nothing to redo once a state is recorded after an undo", () => {
    const history = record(undo(historyAt(["a"], "b")), "c");

    expect(history).toEqual(historyAt(["a"], "c"));
    expect(redo(history)).toBe(history);
  });

  it("should leave the history it is given as it was", () => {
    const history = historyAt(["a"], "b", ["c"]);

    redo(history);

    expect(history).toEqual(historyAt(["a"], "b", ["c"]));
  });
});

describe("canUndo", () => {
  it("should be true when a point comes before the present", () => {
    expect(canUndo(historyAt(["a"], "b"))).toBe(true);
  });

  it("should be false when the present is the oldest point", () => {
    expect(canUndo(createHistory("a"))).toBe(false);
    expect(canUndo(historyAt([], "a", ["b"]))).toBe(false);
  });

  it("should be false when the limit keeps no step", () => {
    expect(canUndo(record(createHistory("a", 0), "b"))).toBe(false);
  });
});

describe("canRedo", () => {
  it("should be true when a point comes after the present", () => {
    expect(canRedo(historyAt([], "a", ["b"]))).toBe(true);
  });

  it("should be false when the present is the newest point", () => {
    expect(canRedo(createHistory("a"))).toBe(false);
    expect(canRedo(historyAt(["a"], "b"))).toBe(false);
  });
});

describe("undoLabel", () => {
  it("should be the label of the step that led to the present", () => {
    const history = record(record(createHistory("a"), "b", { label: "Move" }), "c", { label: "Resize" });

    expect(undoLabel(history)).toBe("Resize");
    expect(undoLabel(undo(history))).toBe("Move");
  });

  it("should be null when the step has no label", () => {
    expect(undoLabel(record(createHistory("a"), "b"))).toBeNull();
  });

  it("should take an empty label for a label", () => {
    expect(undoLabel(record(createHistory("a"), "b", { label: "" }))).toBe("");
  });

  it("should be null when there is nothing to undo", () => {
    const history = record(createHistory("a"), "b", { label: "Move" });

    expect(undoLabel(createHistory("a"))).toBeNull();
    expect(undoLabel(undo(history))).toBeNull();
  });

  it("should be null when the step that led to the present was dropped", () => {
    const history = record(record(createHistory("a", 1), "b", { label: "Move" }), "c", { label: "Resize" });

    expect(undo(history).present.label).toBe("Move");
    expect(undoLabel(undo(history))).toBeNull();
  });
});

describe("redoLabel", () => {
  it("should be the label of the step that leads to the point after the present", () => {
    const history = record(record(createHistory("a"), "b", { label: "Move" }), "c", { label: "Resize" });

    expect(redoLabel(undo(history))).toBe("Resize");
    expect(redoLabel(undo(undo(history)))).toBe("Move");
  });

  it("should be null when the step has no label", () => {
    expect(redoLabel(undo(record(createHistory("a"), "b")))).toBeNull();
  });

  it("should take an empty label for a label", () => {
    expect(redoLabel(undo(record(createHistory("a"), "b", { label: "" })))).toBe("");
  });

  it("should be null when there is nothing to redo", () => {
    expect(redoLabel(createHistory("a"))).toBeNull();
    expect(redoLabel(record(createHistory("a"), "b", { label: "Move" }))).toBeNull();
  });
});

describe("clearHistory", () => {
  it("should forget what came before the present and what was undone", () => {
    expect(clearHistory(historyAt(["a", "b"], "c", ["d"]))).toEqual(historyAt([], "c"));
    expect(clearHistory(historyAt(["a"], "b"))).toEqual(historyAt([], "b"));
    expect(clearHistory(historyAt([], "a", ["b"]))).toEqual(historyAt([], "a"));
  });

  it("should keep the present as it is, and the limit", () => {
    const history = undo(record(record(createHistory("a", 5), "b", { label: "Move" }), "c"));
    const cleared = clearHistory(history);

    expect(cleared.present).toBe(history.present);
    expect(cleared.limit).toBe(5);
  });

  it("should end a run of merged changes, so that the same key starts a new step", () => {
    const run = record(createHistory("a"), "b", NUDGE);
    const history = record(clearHistory(run), "c", NUDGE);

    expect(history.past).toEqual([{ state: "b", label: "Nudge" }]);
    expect(history.present).toEqual({ state: "c", label: "Nudge" });
  });

  it("should change nothing when there is nothing to forget", () => {
    const history = createHistory("a");
    const cleared = clearHistory(historyAt(["a"], "b", ["c"]));

    expect(clearHistory(history)).toBe(history);
    expect(clearHistory(cleared)).toBe(cleared);
  });

  it("should leave the history it is given as it was", () => {
    const history = historyAt(["a"], "b", ["c"]);

    clearHistory(history);

    expect(history).toEqual(historyAt(["a"], "b", ["c"]));
  });
});
