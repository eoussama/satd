import { EDirection } from "@satd/snap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { ENudge } from "../enums/nudge.enum.ts";
import { NUDGE_PAUSE, nudgeSelection } from "./nudge.helper.ts";



/**
 * @description
 * Read where the TextDraws of the store's document are across the canvas
 *
 * @returns The x of each, to four decimals, in the order of the document
 */
function places(): Array<number> {
  return useDocumentStore.getState().history.present.state.textdraws.map(({ position }) => Number(position.x.toFixed(4)));
}

describe("a nudge", () => {
  let now = 0;

  beforeEach(() => {
    now += 100_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    addSprite("a", 100.5, 100);
    addSprite("b", 200, 100);
    useDocumentStore.getState().select(["a", "b"]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should go from pixel to pixel of the target screen, by the first of what is selected, and come home", () => {
    useViewStore.getState().setScreen({ width: 1280, height: 896 });
    nudgeSelection(EDirection.RIGHT, ENudge.PIXEL);

    expect(places()).toEqual([101, 200.5]);

    nudgeSelection(EDirection.LEFT, ENudge.PIXEL);

    expect(places()).toEqual([100.5, 200]);
  });

  it("should come home pixel by pixel where a pixel is no round part of a unit, however far it went and however long it rested", () => {
    const read = (): number => useDocumentStore.getState().history.present.state.textdraws[0]?.position.y ?? 0;

    useViewStore.getState().setScreen({ width: 1920, height: 1080 });

    for (let count = 0; count < 20; count++) {
      nudgeSelection(EDirection.DOWN, ENudge.PIXEL);
    }

    expect((read() - 100) * 1080 / 448).toBeCloseTo(20, 1);

    now += NUDGE_PAUSE;

    for (let count = 0; count < 20; count++) {
      nudgeSelection(EDirection.UP, ENudge.PIXEL);
    }

    expect(read()).toBe(100);
  });

  it("should begin where a TextDraw is once it was put elsewhere", () => {
    useViewStore.getState().setScreen({ width: 1920, height: 1080 });
    nudgeSelection(EDirection.RIGHT, ENudge.PIXEL);
    useDocumentStore.getState().undo();
    nudgeSelection(EDirection.RIGHT, ENudge.SMALL);

    expect(places()).toEqual([101.5, 201]);
  });

  it("should go on with the step of the one before it until the keys rest", () => {
    const { length } = useDocumentStore.getState().history.past;

    nudgeSelection(EDirection.RIGHT, ENudge.SMALL);
    now += NUDGE_PAUSE - 1;
    nudgeSelection(EDirection.RIGHT, ENudge.BIG);

    expect(useDocumentStore.getState().history.past).toHaveLength(length + 1);

    now += NUDGE_PAUSE;
    nudgeSelection(EDirection.RIGHT, ENudge.SMALL);

    expect(places()).toEqual([112.5, 212]);
    expect(useDocumentStore.getState().history.past).toHaveLength(length + 2);
  });

  it("should do nothing while everything that is selected is locked", () => {
    const { history } = useDocumentStore.getState();

    useDocumentStore.getState().setLocked(["a", "b"], true);
    nudgeSelection(EDirection.UP, ENudge.SMALL);

    expect(useDocumentStore.getState().history).toBe(history);
  });
});
