import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EPanel } from "../core/enums/panel.enum.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { usePanelRoom } from "./panel-room.hook.ts";



describe("usePanelRoom", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should keep room for the text for as long as the editor shows", () => {
    vi.stubGlobal("innerWidth", 1024);

    const { unmount } = renderHook(() => usePanelRoom());
    const toggle = (): void => act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));

    toggle();

    expect(useSettingsStore.getState().settings.panels.layers.collapsed).toBe(true);

    toggle();
    unmount();
    toggle();

    expect(useSettingsStore.getState().settings.panels.layers.collapsed).toBe(false);
  });
});
