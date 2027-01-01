import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { watchKeyboard } from "../utils/keyboard.ts";
import { keepTipClosed } from "./tip.helper.ts";



/**
 * @description
 * Have a tooltip ask whether it can open or close
 *
 * @param isOpen - Whether it is to open
 * @param reason - What for
 * @returns True if it is kept as it is
 */
function isKept(isOpen: boolean, reason: string): boolean {
  const cancel = vi.fn();

  keepTipClosed(isOpen, { reason, cancel });

  return cancel.mock.calls.length > 0;
}

describe("a tooltip and the focus", () => {
  let stop: () => void;

  beforeEach(() => {
    stop = watchKeyboard();
  });

  afterEach(() => stop());

  it("should keep closed over what the pointer's work gave the focus", () => {
    window.dispatchEvent(new Event("pointerdown"));

    expect(isKept(true, "trigger-focus")).toBe(true);
  });

  it("should open over what a key went to, and where nothing was pressed with the pointer yet", () => {
    expect(isKept(true, "trigger-focus")).toBe(false);

    window.dispatchEvent(new Event("pointerdown"));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));

    expect(isKept(true, "trigger-focus")).toBe(false);
  });

  it("should open over what the pointer points at, and close whatever for", () => {
    window.dispatchEvent(new Event("pointerdown"));

    expect(isKept(true, "trigger-hover")).toBe(false);
    expect(isKept(false, "trigger-focus")).toBe(false);
    expect(isKept(false, "escape-key")).toBe(false);
  });
});
