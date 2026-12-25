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
