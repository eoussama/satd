import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FakeLocks } from "../../test/locks.ts";
import { CLEANING_LOCK, CLEANING_WAIT, WINDOW_LOCK } from "../consts/window.const.ts";
import { doAlone, isAlone, joinWindows, leaveWindows } from "./company.helper.ts";



let locks: FakeLocks;

describe("the windows that are open", () => {
  beforeEach(() => {
    locks = new FakeLocks();
    vi.stubGlobal("navigator", { locks });
  });

  afterEach(() => {
    leaveWindows();
    vi.unstubAllGlobals();
  });

  it("should count this one until it is closed, once", async () => {
    await joinWindows();
    await joinWindows();

    expect(locks.held).toEqual([WINDOW_LOCK]);

    leaveWindows();
    await vi.waitFor(() => expect(locks.held).toEqual([]));
  });

  it("should let a window that is alone do what only such a one may", async () => {
    await joinWindows();

    expect(await doAlone(async () => 7)).toBe(7);
  });

  it("should keep a window from it that is not alone, and one that was never counted", async () => {
    const work = vi.fn(async () => 7);

    expect(await doAlone(work)).toBeNull();

    await joinWindows();

    const close = locks.holdElsewhere(WINDOW_LOCK, false, "shared");

    expect(await doAlone(work)).toBeNull();
    expect(work).not.toHaveBeenCalled();

    close();
    await vi.waitFor(async () => expect(await doAlone(work)).toBe(7));
  });

  it("should keep a window that opens waiting for one that is cleaning", async () => {
    const done = locks.holdElsewhere(CLEANING_LOCK);
    const joined = vi.fn();

    void joinWindows().then(joined);
    await vi.waitFor(() => expect(locks.held).toContain(WINDOW_LOCK));

    expect(joined).not.toHaveBeenCalled();

    done();
    await vi.waitFor(() => expect(joined).toHaveBeenCalledOnce());
  });

  it("should wait no longer than a moment for one that does not get done with cleaning", async () => {
    const wait = new AbortController();
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(wait.signal);

    locks.holdElsewhere(CLEANING_LOCK);

    const joining = joinWindows();

    await vi.waitFor(() => expect(timeout).toHaveBeenCalledWith(CLEANING_WAIT));
    setTimeout(() => wait.abort(new DOMException("It took too long.", "TimeoutError")));

    await expect(joining).resolves.toBeUndefined();
    expect(await isAlone()).toBe(true);
    timeout.mockRestore();
  });

  it("should not be known in a browser that has no locks, where none is alone", async () => {
    vi.stubGlobal("navigator", {});
    await joinWindows();

    expect(await doAlone(async () => 7)).toBeNull();
  });

  it("should open all the same in a browser that refuses to lock anything", async () => {
    locks.refused = new DOMException("The operation is insecure.", "SecurityError");

    await expect(joinWindows()).resolves.toBeUndefined();
    expect(await doAlone(async () => 7)).toBeNull();
  });
});
