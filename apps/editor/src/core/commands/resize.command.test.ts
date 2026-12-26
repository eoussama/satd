import type { TCommand } from "../enums/command.enum.ts";

import { undoLabel } from "@satd/history";
import { createTextDraw, EAlignment } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { ECommand } from "../enums/command.enum.ts";
import { findCommand, runCommand } from "./command.helper.ts";
import { NUDGE_PAUSE } from "./nudge.helper.ts";



/**
 * @description
 * Read the position and the text size of a TextDraw of the store's document
 *
 * @param index - Which TextDraw, counted from the first
 * @returns The four numbers, to four decimals
 */
function box(index: number = 0): ReadonlyArray<number> {
  const { position, textSize } = useDocumentStore.getState().history.present.state.textdraws[index]!;

  return [position.x, position.y, textSize.x, textSize.y].map(value => Number(value.toFixed(4)));
}

describe("the commands that resize", () => {
  let now = 0;

  beforeEach(() => {
    now += 100_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    useViewStore.getState().setScreen({ width: 1280, height: 896 });
    addSprite("a", 100, 100, 50, 40);
    addSprite("b", 200, 100, 50, 40);
    useDocumentStore.getState().select(["a"]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each<readonly [TCommand, ReadonlyArray<number>]>([
    [ECommand.WIDEN, [100, 100, 51, 40]],
    [ECommand.NARROW, [100, 100, 49, 40]],
    [ECommand.HEIGHTEN, [100, 100, 50, 41]],
    [ECommand.SHORTEN, [100, 100, 50, 39]],
    [ECommand.BIG_WIDEN, [100, 100, 60, 40]],
    [ECommand.BIG_NARROW, [100, 100, 40, 40]],
    [ECommand.BIG_HEIGHTEN, [100, 100, 50, 50]],
    [ECommand.BIG_SHORTEN, [100, 100, 50, 30]],
  ])("should move the far edge by the nudge of the settings with %s, and leave the place alone", (id, expected) => {
    runCommand(id);

    expect(box()).toEqual(expected);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Resize");
    expect(useToolStore.getState().held).toBeNull();
  });

  it("should be one step for as long as the keys do not rest, whichever way each goes", () => {
    const { length } = useDocumentStore.getState().history.past;

    for (const id of [ECommand.WIDEN, ECommand.WIDEN, ECommand.HEIGHTEN]) {
      runCommand(id);
      now += 50;
    }

    expect(box()).toEqual([100, 100, 52, 41]);
    expect(useDocumentStore.getState().history.past).toHaveLength(length + 1);

    now += NUDGE_PAUSE;
    runCommand(ECommand.WIDEN);

    expect(useDocumentStore.getState().history.past).toHaveLength(length + 2);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();

    expect(box()).toEqual([100, 100, 50, 40]);
    expect(useDocumentStore.getState().selection).toEqual(["a"]);
  });

  it("should leave something of what is made smaller, and never turn it around", () => {
    for (let press = 0; press < 8; press++) {
      runCommand(ECommand.BIG_NARROW);
    }

    expect(box()).toEqual([100, 100, 1, 40]);
  });

  it("should take the step sizes are rounded to where the nudge is less, which would be rounded away", () => {
    useSettingsStore.getState().setCanvas({ roundStep: 5 });
    runCommand(ECommand.WIDEN);

    expect(box()).toEqual([100, 100, 55, 40]);
  });

  it("should scale several together", () => {
    useDocumentStore.getState().select(["a", "b"]);
    runCommand(ECommand.BIG_WIDEN);

    expect(box(0)[0]).toBe(100);
    expect(box(0)[2]).toBeGreaterThan(50);
    expect(box(1)[0]! + box(1)[2]!).toBeCloseTo(260, 0);
  });

  it("should not be there for what is locked, for nothing, and for the width of letters the game gives no side", () => {
    expect(findCommand(ECommand.WIDEN)?.isAvailable()).toBe(true);

    useDocumentStore.getState().setLocked(["a"], true);

    expect(findCommand(ECommand.WIDEN)?.isAvailable()).toBe(false);

    useDocumentStore.getState().change("Add", document => ({ ...document, textdraws: [...document.textdraws, createTextDraw({ id: "r", name: "R", text: "Right", alignment: EAlignment.RIGHT, position: { x: 300, y: 100 } })] }), null, ["r"]);

    expect(findCommand(ECommand.WIDEN)?.isAvailable()).toBe(false);
    expect(findCommand(ECommand.HEIGHTEN)?.isAvailable()).toBe(true);
  });
});
