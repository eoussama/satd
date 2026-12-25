import type { TCommand } from "../enums/command.enum.ts";

import { undoLabel } from "@satd/history";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { ECommand } from "../enums/command.enum.ts";
import { runCommand } from "./command.helper.ts";
import { NUDGE_PAUSE } from "./nudge.helper.ts";



/**
 * @description
 * Read where a TextDraw of the store's document is
 *
 * @param index - Which TextDraw, counted from the first
 * @returns Its x and its y, to four decimals
 */
function place(index: number = 0): ReadonlyArray<number> {
  const { x, y } = useDocumentStore.getState().history.present.state.textdraws[index]?.position ?? { x: 0, y: 0 };

  return [Number(x.toFixed(4)), Number(y.toFixed(4))];
}

/**
 * @description
 * Count the steps the history can undo
 *
 * @returns How many there are
 */
function steps(): number {
  return useDocumentStore.getState().history.past.length;
}

describe("the nudge commands", () => {
  let now = 0;

  beforeEach(() => {
    now += 100_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    addSprite("a", 100, 100);
    addSprite("b", 300.5, 100);
    useDocumentStore.getState().select(["a"]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each<readonly [TCommand, ReadonlyArray<number>]>([
    [ECommand.NUDGE_LEFT, [99, 100]],
    [ECommand.NUDGE_RIGHT, [101, 100]],
    [ECommand.NUDGE_UP, [100, 99]],
    [ECommand.NUDGE_DOWN, [100, 101]],
    [ECommand.BIG_NUDGE_LEFT, [90, 100]],
    [ECommand.BIG_NUDGE_RIGHT, [110, 100]],
    [ECommand.BIG_NUDGE_UP, [100, 90]],
    [ECommand.BIG_NUDGE_DOWN, [100, 110]],
    [ECommand.PIXEL_NUDGE_LEFT, [99.67, 100]],
    [ECommand.PIXEL_NUDGE_RIGHT, [100.33, 100]],
    [ECommand.PIXEL_NUDGE_UP, [100, 99.59]],
    [ECommand.PIXEL_NUDGE_DOWN, [100, 100.41]],
  ])("should move what is selected with %s", (command, expected) => {
    runCommand(command);

    expect(place()).toEqual(expected);
    expect(place(1)).toEqual([300.5, 100]);
  });

  it("should go as far as the settings say", () => {
    useSettingsStore.getState().setCanvas({ nudge: 0.5, bigNudge: 8 });
    runCommand(ECommand.NUDGE_RIGHT);
    runCommand(ECommand.BIG_NUDGE_DOWN);

    expect(place()).toEqual([100.5, 108]);
  });

  it("should move several by as much, and leave those that are locked", () => {
    useDocumentStore.getState().select(["a", "b"]);
    runCommand(ECommand.NUDGE_RIGHT);

    expect([place(0), place(1)]).toEqual([[101, 100], [301.5, 100]]);

    useDocumentStore.getState().setLocked(["b"], true);
    runCommand(ECommand.NUDGE_RIGHT);

    expect([place(0), place(1)]).toEqual([[102, 100], [301.5, 100]]);
  });

  it("should be one step for as long as the keys do not rest, and another after that", () => {
    const before = steps();

    for (let press = 0; press < 5; press++) {
      now += 100;
      runCommand(press % 2 === 0 ? ECommand.NUDGE_RIGHT : ECommand.NUDGE_DOWN);
    }

    expect(place()).toEqual([103, 102]);
    expect(steps()).toBe(before + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Nudge");

    now += NUDGE_PAUSE;
    runCommand(ECommand.NUDGE_RIGHT);

    expect(steps()).toBe(before + 2);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();

    expect(place()).toEqual([100, 100]);
  });

  it("should be another step for another selection", () => {
    const before = steps();

    runCommand(ECommand.NUDGE_RIGHT);
    useDocumentStore.getState().select(["b"]);
    runCommand(ECommand.NUDGE_RIGHT);

    expect(steps()).toBe(before + 2);
  });

  it("should not be available while nothing is selected that can move", () => {
    useDocumentStore.getState().setLocked(["a"], true);

    expect(runCommand(ECommand.NUDGE_LEFT)).toBe(false);

    useDocumentStore.getState().select([]);

    expect(runCommand(ECommand.NUDGE_LEFT)).toBe(false);
  });
});
