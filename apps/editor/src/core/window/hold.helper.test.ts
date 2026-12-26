import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FakeLocks } from "../../test/locks.ts";
import { PROJECT_LOCK_PREFIX } from "../consts/window.const.ts";
import { holdProject, isHeld, listHeldElsewhere, releaseProject, watchLosses } from "./hold.helper.ts";



const NAME = `${PROJECT_LOCK_PREFIX}one`;

let locks: FakeLocks;

describe("the project a window holds", () => {
  beforeEach(() => {
    locks = new FakeLocks();
    vi.stubGlobal("navigator", { locks });
  });

  afterEach(() => {
    ["one", "two"].forEach(releaseProject);
    vi.unstubAllGlobals();
  });

  it("should be held by this window until it gives it back", async () => {
    expect(await holdProject("one")).toBe(true);
    expect(await holdProject("one")).toBe(true);
    expect(isHeld("one")).toBe(true);
    expect(locks.held).toEqual([NAME]);

    releaseProject("one");
    await vi.waitFor(() => expect(locks.held).toEqual([]));

    expect(isHeld("one")).toBe(false);
  });

  it("should not be held while another window has it", async () => {
    const close = locks.holdElsewhere(NAME);

    expect(await holdProject("one")).toBe(false);
    expect(isHeld("one")).toBe(false);

    close();
    await vi.waitFor(async () => expect(await holdProject("one")).toBe(true));
  });

  it("should be waited for when it is asked to, and given up on once the wait is over", async () => {
    const close = locks.holdElsewhere(NAME);

    expect(await holdProject("one", { wait: 20 })).toBe(false);

    const holding = holdProject("one", { wait: 5000 });

    close();

    expect(await holding).toBe(true);
  });

  it("should be taken over from another window, and told of when another takes it over from this one", async () => {
    const lost: Array<string> = [];
    const stop = watchLosses(id => lost.push(id));

    locks.holdElsewhere(NAME);

    expect(await holdProject("one", { steal: true })).toBe(true);
    expect(lost).toEqual([]);

    locks.holdElsewhere(NAME, true);
    await vi.waitFor(() => expect(lost).toEqual(["one"]));

    expect(isHeld("one")).toBe(false);

    stop();
  });

  it("should not count as lost when this window takes it over from itself", async () => {
    const lost: Array<string> = [];
    const stop = watchLosses(id => lost.push(id));

    await holdProject("one");

    expect(await holdProject("one", { steal: true })).toBe(true);
    expect(lost).toEqual([]);
    expect(isHeld("one")).toBe(true);

    stop();
  });

  it("should be held beside the others, and given back without them", async () => {
    await holdProject("one");
    await holdProject("two");
    releaseProject("one");

    expect([isHeld("one"), isHeld("two")]).toEqual([false, true]);
  });

  it("should be told apart from those other windows hold", async () => {
    await holdProject("one");
    locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}two`);
    locks.holdElsewhere("something else");

    expect(await listHeldElsewhere()).toEqual(new Set(["two"]));
  });

  it("should be held without a lock in a browser that has none, or refuses to give any", async () => {
    vi.stubGlobal("navigator", {});
    expect(await holdProject("one")).toBe(true);
    expect(await listHeldElsewhere()).toEqual(new Set());
    expect(isHeld("one")).toBe(true);
    releaseProject("one");

    locks.refused = new DOMException("The operation is insecure.", "SecurityError");
    vi.stubGlobal("navigator", { locks });
    expect(await holdProject("one")).toBe(true);
  });
});
