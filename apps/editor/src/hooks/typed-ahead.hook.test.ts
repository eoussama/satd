import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useTypedAhead } from "./typed-ahead.hook.ts";



describe("useTypedAhead", () => {
  it("should keep what is typed for the time the picker is open, and start with nothing the next time", () => {
    const { result, rerender } = renderHook(({ turn }) => useTypedAhead(turn), { initialProps: { turn: 1 } });

    expect(result.current[0]).toEqual({ text: "", isEntered: false });
    act(() => result.current[1]({ text: "sultan", isEntered: true }));
    expect(result.current[0]).toEqual({ text: "sultan", isEntered: true });

    rerender({ turn: 2 });
    expect(result.current[0]).toEqual({ text: "", isEntered: false });
  });
});
