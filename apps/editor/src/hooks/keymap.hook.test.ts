import { findShortcuts } from "@satd/keymap";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { KEYMAP } from "../core/consts/keymap.const.ts";
import { ECommand } from "../core/enums/command.enum.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { useKeymap } from "./keymap.hook.ts";



describe("useKeymap", () => {
  it("should give the defaults of every command until the user changes a shortcut", () => {
    expect(renderHook(() => useKeymap()).result.current).toEqual(KEYMAP);
  });

  it("should follow the shortcuts of the settings", () => {
    const { result } = renderHook(() => useKeymap());

    act(() => useSettingsStore.getState().setShortcuts({ [ECommand.UNDO]: [{ mod: true, alt: false, shift: false, key: "u" }] }));

    expect(findShortcuts(result.current, ECommand.UNDO)).toEqual([{ mod: true, alt: false, shift: false, key: "u" }]);
  });

  it("should give the same keymap when the settings change in something else", () => {
    const { result } = renderHook(() => useKeymap());
    const before = result.current;

    act(() => useSettingsStore.getState().setCanvas({ nudge: 5 }));

    expect(result.current).toBe(before);
  });
});
