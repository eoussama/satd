import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { IDLE_LIMIT, IDLE_WAIT } from "../consts/loading.const.ts";
import { whenIdle } from "./idle.ts";



describe("what waits for the browser to have nothing else to do", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("should be done once the browser says so", () => {
    const work = vi.fn();
    const ask = vi.fn(() => 7);
    const cancel = vi.fn();

    vi.stubGlobal("requestIdleCallback", ask);
    vi.stubGlobal("cancelIdleCallback", cancel);
    whenIdle(work)();

    expect(ask).toHaveBeenCalledWith(work, { timeout: IDLE_LIMIT });
    expect(cancel).toHaveBeenCalledWith(7);
  });

  it("should be done a moment later in a browser that does not say, unless it is given up on", () => {
    const work = vi.fn();

    vi.stubGlobal("requestIdleCallback", undefined);
    whenIdle(work);
    whenIdle(work)();

    vi.advanceTimersByTime(IDLE_WAIT - 1);

    expect(work).not.toHaveBeenCalled();

    vi.runAllTimers();

    expect(work).toHaveBeenCalledTimes(1);
  });
});
