import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MENU_SAY_DELAY } from "../../../core/consts/menu.const.ts";
import MenuCount from "./MenuCount.tsx";



describe("what is said of how much the command menu has", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should be said once the typing rests, and only the last of it", () => {
    const { container, rerender } = render(<MenuCount message="120 results" />);

    act(() => vi.advanceTimersByTime(MENU_SAY_DELAY - 1));
    rerender(<MenuCount message="3 results" />);
    act(() => vi.advanceTimersByTime(MENU_SAY_DELAY - 1));

    expect(container.textContent).toBe("");

    act(() => vi.advanceTimersByTime(1));

    expect(container.querySelector("[aria-live=polite]")?.textContent).toBe("3 results");
  });
});
