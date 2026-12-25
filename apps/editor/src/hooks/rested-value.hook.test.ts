import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useRestedValue } from "./rested-value.hook.ts";



const DELAY = 150;

describe("useRestedValue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should give the value there is to start with, and another one once it has stayed the same for a moment", () => {
    const { result, rerender } = renderHook(({ value }) => useRestedValue(value, DELAY), { initialProps: { value: "" } });

    for (const value of ["H", "Hu", "Hud"]) {
      rerender({ value });
      act(() => void vi.advanceTimersByTime(DELAY - 1));

      expect(result.current).toBe("");
    }

    act(() => void vi.advanceTimersByTime(1));

    expect(result.current).toBe("Hud");
  });

  it("should wait for nothing when the value is back to what it was, nor once nothing follows it", () => {
    const { result, rerender, unmount } = renderHook(({ value }) => useRestedValue(value, DELAY), { initialProps: { value: "a" } });

    rerender({ value: "b" });
    rerender({ value: "a" });

    expect(vi.getTimerCount()).toBe(0);
    expect(result.current).toBe("a");

    rerender({ value: "b" });
    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
