import { describe, expect, it, vi } from "vitest";

import { changeAtOnce, onceChanged } from "./at-once.ts";



describe("several changes as one", () => {
  it("should tell a listener at each change made by itself", () => {
    const listener = vi.fn();
    const told = onceChanged(listener);

    told();
    told();

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("should tell each listener once, after the last change", () => {
    const seen: Array<string> = [];
    const first = onceChanged(() => seen.push("first"));
    const second = onceChanged(() => seen.push("second"));

    changeAtOnce(() => {
      first();
      second();
      first();
      seen.push("changed");
    });

    expect(seen).toEqual(["changed", "first", "second"]);
  });

  it("should take changes within others as part of them", () => {
    const listener = vi.fn();
    const told = onceChanged(listener);

    changeAtOnce(() => {
      changeAtOnce(told);
      expect(listener).not.toHaveBeenCalled();
      told();
    });

    expect(listener).toHaveBeenCalledOnce();
  });

  it("should tell of what was changed when something goes wrong in the middle, and at once from then on", () => {
    const listener = vi.fn();
    const told = onceChanged(listener);

    expect(() => changeAtOnce(() => {
      told();
      throw new Error("no");
    })).toThrow("no");
    expect(listener).toHaveBeenCalledOnce();

    told();

    expect(listener).toHaveBeenCalledTimes(2);
  });
});
