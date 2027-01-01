import type { KeyboardEvent, MouseEvent } from "react";

import { describe, expect, it, vi } from "vitest";

import { clickOnce, pressOnce } from "./press.helper.ts";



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

describe("a double click in the tour", () => {
  it("should press with its first click alone, and with a click no pointer made", () => {
    const stop = vi.fn();
    const [none, first, second] = [0, 1, 2].map(detail => Object.assign(new MouseEvent("click", { detail, cancelable: true }), { stopPropagation: stop }));

    clickOnce(none as unknown as MouseEvent);
    clickOnce(first as unknown as MouseEvent);
    expect([none?.defaultPrevented, first?.defaultPrevented, stop.mock.calls.length]).toEqual([false, false, 0]);

    clickOnce(second as unknown as MouseEvent);
    expect([second?.defaultPrevented, stop.mock.calls.length]).toEqual([true, 1]);
  });
});
