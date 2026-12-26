import { afterEach, describe, expect, it, vi } from "vitest";

import { handBack, keepWithTab, readKept } from "./keeper.helper.ts";



let stops: Array<() => void> = [];

describe("what parts of the editor keep with a tab", () => {
  afterEach(() => {
    stops.forEach(stop => stop());
    stops = [];
  });

  it("should be read of every part, and handed back to the one it is of", () => {
    let scroll = 40;
    const take = vi.fn();

    stops.push(
      keepWithTab("scroll", { read: () => scroll, take: kept => scroll = kept ?? 0 }),
      keepWithTab("caret", { read: () => "here", take }),
    );

    const kept = readKept();

    scroll = 7;
    handBack(kept);

    expect(scroll).toBe(40);
    expect(take).toHaveBeenCalledExactlyOnceWith("here");
  });

  it("should be nothing for a project a part has nothing of", () => {
    const take = vi.fn();

    stops.push(keepWithTab("caret", { read: () => "here", take }));
    handBack(new Map());

    expect(take).toHaveBeenCalledExactlyOnceWith(null);
  });

  it("should be asked for no more of a part that is gone, and still of the one that took its name", () => {
    const first = keepWithTab("caret", { read: () => "first", take: () => {} });

    stops.push(keepWithTab("caret", { read: () => "second", take: () => {} }));
    first();

    expect(readKept()).toEqual(new Map([["caret", "second"]]));

    stops.pop()?.();

    expect(readKept()).toEqual(new Map());
  });
});
