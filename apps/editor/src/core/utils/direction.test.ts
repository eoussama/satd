import { afterEach, describe, expect, it } from "vitest";

import { getWay, isMirrored, toReadingKey } from "./direction.ts";



describe("the way the editor runs", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("dir");
  });

  it("should be from the left unless the page says otherwise", () => {
    expect(isMirrored()).toBe(false);
    expect(getWay()).toBe(1);
    expect(["ArrowLeft", "ArrowRight", "Home"].map(toReadingKey)).toEqual(["ArrowLeft", "ArrowRight", "Home"]);
  });

  it("should turn the arrow keys round where it is from the right, and no other key", () => {
    document.documentElement.dir = "rtl";

    expect(isMirrored()).toBe(true);
    expect(getWay()).toBe(-1);
    expect(["ArrowLeft", "ArrowRight", "ArrowUp", "End", "a"].map(toReadingKey)).toEqual(["ArrowRight", "ArrowLeft", "ArrowUp", "End", "a"]);
  });
});
