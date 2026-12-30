import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MIDDLE_MIN_WIDTH, PANEL_DEFAULT_WIDTH, SHEET_PANEL_WIDTHS } from "../core/consts/panel.const.ts";
import { EPanel } from "../core/enums/panel.enum.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { usePanelWidth } from "./panel-width.hook.ts";



describe("usePanelWidth", () => {
  beforeEach(() => {
    vi.stubGlobal("innerWidth", 1440);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be the width the panel was left at, and follow it", () => {
    const { result } = renderHook(() => usePanelWidth(EPanel.LAYERS));

    expect(result.current).toBe(PANEL_DEFAULT_WIDTH);

    act(() => useSettingsStore.getState().resizePanel(EPanel.LAYERS, 300));

    expect(result.current).toBe(300);
  });

  it("should be less in a window that leaves the stage no room beside the text", () => {
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));

    const { result } = renderHook(() => usePanelWidth(EPanel.SHEET));

    expect(result.current).toBe(SHEET_PANEL_WIDTHS.initial);

    vi.stubGlobal("innerWidth", 1200);
    act(() => void window.dispatchEvent(new Event("resize")));

    expect(result.current).toBe(1200 - MIDDLE_MIN_WIDTH - 2 * PANEL_DEFAULT_WIDTH);
  });
});
