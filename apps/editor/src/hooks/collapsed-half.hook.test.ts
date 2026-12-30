import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EHalf } from "../core/enums/half.enum.ts";
import { useHalvesStore } from "../state/halves.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { useCollapsedHalf } from "./collapsed-half.hook.ts";



describe("useCollapsedHalf", () => {
  it("should be the half that is collapsed, and follow it", () => {
    const { result } = renderHook(() => useCollapsedHalf());

    expect(result.current).toBeNull();

    act(() => useSettingsStore.getState().setHalves({ collapsed: EHalf.PROPERTIES }));

    expect(result.current).toBe(EHalf.PROPERTIES);

    act(() => useSettingsStore.getState().setHalves({ collapsed: null }));
    act(() => useHalvesStore.getState().measure(200));

    expect(result.current).toBe(EHalf.LAYERS);
  });

  it("should not render again while the panel is only shared otherwise", () => {
    let renders = 0;

    renderHook(() => {
      renders += 1;

      return useCollapsedHalf();
    });

    const before = renders;

    act(() => useSettingsStore.getState().setHalves({ share: 0.3 }));
    act(() => useHalvesStore.getState().measure(700));

    expect(renders).toBe(before);
  });
});
