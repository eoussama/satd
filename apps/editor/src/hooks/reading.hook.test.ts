import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { READING_DELAY } from "../core/consts/import.const.ts";
import { useReading } from "./reading.hook.ts";



const [ONE, TWO] = ["a = TextDrawCreate(1.0, 2.0, \"a\");", "a = TextDrawCreate(1.0, 2.0, \"a\"); b = TextDrawCreate(1.0, 2.0, \"b\");"];

describe("useReading", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should read the code there is to start with at once", () => {
    expect(renderHook(() => useReading(ONE)).result.current.textdraws).toHaveLength(1);
  });

  it("should read code that changed a moment later, once for every change made meanwhile", () => {
    const { result, rerender } = renderHook(({ source }) => useReading(source), { initialProps: { source: "" } });

    rerender({ source: ONE });
    act(() => void vi.advanceTimersByTime(READING_DELAY - 1));
    rerender({ source: TWO });
    act(() => void vi.advanceTimersByTime(READING_DELAY - 1));

    expect(result.current.source).toBe("");

    act(() => void vi.advanceTimersByTime(1));

    expect(result.current.source).toBe(TWO);
    expect(result.current.textdraws).toHaveLength(2);
  });
});
