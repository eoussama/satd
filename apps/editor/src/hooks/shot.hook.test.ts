import type { TNullable } from "@eoussama/core";

import type { IShot, IShotInit } from "../core/types/shot.type.ts";

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useShot } from "./shot.hook.ts";



/**
 * @description
 * A picture that was asked for, which the test answers for
 */
interface IAsked {

  /**
   * @description
   * What it was asked for with
   */
  readonly init: IShotInit;

  /**
   * @description
   * Told when it is no longer wanted
   */
  readonly signal: AbortSignal;

  /**
   * @description
   * Give the picture
   */
  readonly give: (shot: IShot) => void;

  /**
   * @description
   * Fail to give one
   */
  readonly fail: (error: Error) => void;
}

const asked: Array<IAsked> = [];
const [FIRST, SECOND]: [IShotInit, IShotInit] = [{ scale: 1, background: true, hud: false, around: null }, { scale: 2, background: true, hud: false, around: null }];
const SHOT: IShot = { file: new Blob(["x"]), size: { width: 1, height: 1 }, notes: [] };

vi.mock("../core/shot/shot.helper.ts", () => ({
  takeShot: async (init: IShotInit, signal: AbortSignal) => new Promise<IShot>((give, fail) => asked.push({ init, signal, give, fail })),
}));

describe("useShot", () => {
  beforeEach(() => {
    let count = 0;

    asked.length = 0;
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:${++count}`);
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should give the picture once it is painted, with its address on the page", async () => {
    const { result } = renderHook(() => useShot(FIRST));

    expect(result.current).toEqual({ shot: null, url: null, failure: null, painting: true });

    await act(async () => asked[0]?.give(SHOT));

    expect(result.current).toEqual({ shot: SHOT, url: "blob:1", failure: null, painting: false });
  });

  it("should keep the last picture while the next one is painted, and let go of it then", async () => {
    const { result, rerender } = renderHook(({ init }) => useShot(init), { initialProps: { init: FIRST } });

    await act(async () => asked[0]?.give(SHOT));
    rerender({ init: SECOND });

    expect(result.current).toMatchObject({ shot: SHOT, url: "blob:1", painting: true });
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    await act(async () => asked[1]?.give({ ...SHOT, notes: ["Missing"] }));

    expect(result.current).toMatchObject({ shot: { notes: ["Missing"] }, url: "blob:2", painting: false });
    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:1");
  });

  it("should give up on a picture that is no longer wanted, whatever comes of it", async () => {
    const { result, rerender, unmount } = renderHook(({ init }) => useShot(init), { initialProps: { init: FIRST } });

    rerender({ init: SECOND });

    expect(asked.map(({ signal }) => signal.aborted)).toEqual([true, false]);

    await act(async () => asked[0]?.give(SHOT));

    expect(result.current.shot).toBeNull();

    unmount();

    expect(asked[1]?.signal.aborted).toBe(true);
  });

  it("should tell why there is no picture", async () => {
    const { result } = renderHook(() => useShot(FIRST));

    await act(async () => asked[0]?.fail(new Error("Nothing of what is selected is on the screen.")));

    expect(result.current).toEqual({ shot: null, url: null, failure: "Nothing of what is selected is on the screen.", painting: false });
  });

  it("should ask for none while none is wanted", () => {
    const { result } = renderHook(() => useShot(null as TNullable<IShotInit>));

    expect(asked).toEqual([]);
    expect(result.current.painting).toBe(false);
  });
});
