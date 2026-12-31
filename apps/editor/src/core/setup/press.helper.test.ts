import type { KeyboardEvent } from "react";

import { describe, expect, it } from "vitest";

import { pressOnce } from "./press.helper.ts";



/**
 * @description
 * Press a key
 *
 * @param key - The key
 * @param repeat - Whether it is held since before
 * @returns Whether it was kept from what has the focus
 */
function isKept(key: string, repeat: boolean): boolean {
  const event = new KeyboardEvent("keydown", { key, repeat, cancelable: true });

  pressOnce(event as unknown as KeyboardEvent);

  return event.defaultPrevented;
}

describe("a key that is held in the setup and the tour", () => {
  it("should press what has the focus once with Enter, and leave every other key alone", () => {
    expect(isKept("Enter", false)).toBe(false);
    expect(isKept("Enter", true)).toBe(true);
    expect(isKept("Tab", true)).toBe(false);
    expect(isKept("ArrowRight", true)).toBe(false);
  });
});
