import type { IPlayZone } from "../core/types/play.type.ts";

import { describe, expect, it, vi } from "vitest";

import { usePlayStore } from "./play.state.ts";



const ZONE: IPlayZone = { id: "buy", label: "Buy", rect: { x: 10, y: 20, width: 100, height: 20 }, isHit: true, place: { x: 60, y: 30 } };

/**
 * @description
 * Count how often the store tells of a change while something is done
 *
 * @param work - What is done
 * @returns How many times it told
 */
function countTold(work: () => void): number {
  const listener = vi.fn();
  const unsubscribe = usePlayStore.subscribe(listener);

  work();
  unsubscribe();

  return listener.mock.calls.length;
}

describe("the play store", () => {
  it("should start with the player selecting, nothing pointed at, nothing told, and the rectangles out of sight", () => {
    expect(usePlayStore.getState()).toMatchObject({ isSelecting: true, showsAreas: false, zones: [], pointed: [], click: null, isPainting: true });
  });

  it("should take what the cursor points at, and tell nobody while that is the same", () => {
    const { point } = usePlayStore.getState();

    expect(countTold(() => {
      point([]);
      point(["one", "two"]);
      point(["one", "two"]);
      point(["one"]);
    })).toBe(2);
    expect(usePlayStore.getState().pointed).toEqual(["one"]);
  });

  it("should take what can be selected, and tell nobody while it is the same in the same place", () => {
    const { takeZones } = usePlayStore.getState();

    takeZones([ZONE]);

    const { zones } = usePlayStore.getState();

    expect(countTold(() => takeZones([{ ...ZONE, rect: { ...ZONE.rect } }]))).toBe(0);
    expect(usePlayStore.getState().zones).toBe(zones);
    expect(countTold(() => takeZones([{ ...ZONE, rect: { ...ZONE.rect, x: 11 } }]))).toBe(1);
  });

  it("should tell one click from the next on the same TextDraw, until they are forgotten", () => {
    const { forget, tell } = usePlayStore.getState();

    tell("buy", "OnPlayerClickTextDraw(playerid, Text:Buy)");
    tell("buy", "OnPlayerClickTextDraw(playerid, Text:Buy)");

    expect(usePlayStore.getState().click).toEqual({ id: "buy", call: "OnPlayerClickTextDraw(playerid, Text:Buy)", count: 2 });
    expect(countTold(forget)).toBe(1);
    expect(countTold(forget)).toBe(0);
    expect(usePlayStore.getState().click).toBeNull();
  });

  it("should forget the click as the selecting is switched off or on", () => {
    usePlayStore.getState().tell("buy", "OnPlayerClickTextDraw(playerid, Text:Buy)");
    usePlayStore.getState().setSelecting(true);

    expect(usePlayStore.getState().click).not.toBeNull();

    usePlayStore.getState().setSelecting(false);

    expect(usePlayStore.getState()).toMatchObject({ isSelecting: false, click: null });
  });

  it("should show the rectangles once asked to, and know whether the graphics card paints", () => {
    usePlayStore.getState().setAreas(true);
    usePlayStore.getState().setPainting(false);

    expect(usePlayStore.getState()).toMatchObject({ showsAreas: true, isPainting: false });
    expect(countTold(() => {
      usePlayStore.getState().setAreas(true);
      usePlayStore.getState().setPainting(false);
    })).toBe(0);
  });
});
