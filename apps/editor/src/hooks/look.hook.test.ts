import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ETheme } from "../core/enums/theme.enum.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { giveSystem } from "../test/system.ts";
import { useLook } from "./look.hook.ts";



describe("the look of the editor", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute("data-look");
  });

  it("should go by the settings for as long as the editor shows", () => {
    giveSystem(false);

    const { unmount } = renderHook(() => useLook());

    act(() => useSettingsStore.getState().setEditor({ theme: ETheme.LIGHT }));
    expect(document.documentElement.dataset.look).toBe("light");

    unmount();
    useSettingsStore.getState().setEditor({ theme: ETheme.DARK });
    expect(document.documentElement.dataset.look).toBe("light");
  });
});
