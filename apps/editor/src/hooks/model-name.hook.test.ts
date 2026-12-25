import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useCustomStore } from "../state/custom.state.ts";
import { useModelStore } from "../state/model.state.ts";
import { createCustom } from "../test/custom.ts";
import { useModelName } from "./model-name.hook.ts";



describe("useModelName", () => {
  it("should give the name of a model as soon as the game's names are known", () => {
    const { result } = renderHook(() => useModelName(1337));

    expect(result.current).toBeNull();
    act(() => useModelStore.getState().take(new Map([[1337, "bin"]])));
    expect(result.current).toBe("bin");
  });

  it("should follow the custom models of the project", () => {
    const { result } = renderHook(() => useModelName(-2000));

    act(() => useCustomStore.getState().open([createCustom(-2000)]));
    expect(result.current).toBe("model-2000");
    act(() => useCustomStore.getState().remove(-2000));
    expect(result.current).toBeNull();
  });

  it("should leave what shows another model as it is", () => {
    const render = vi.fn(() => useModelName(411));

    renderHook(render);
    act(() => useModelStore.getState().take(new Map([[1337, "bin"]])));
    act(() => useCustomStore.getState().open([createCustom(-2000)]));

    expect(render).toHaveBeenCalledOnce();
  });
});
