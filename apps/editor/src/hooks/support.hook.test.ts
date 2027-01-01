import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TIP_STORAGE_KEY } from "../core/consts/storage.const.ts";
import { addSprite } from "../test/pointer.ts";
import { useSupport } from "./support.hook.ts";



describe("useSupport", () => {
  it("should count the day the document is changed on, until the editor is gone", () => {
    const { unmount } = renderHook(() => useSupport());

    act(() => void addSprite("a", 100, 100));

    expect(localStorage.getItem(TIP_STORAGE_KEY)).toContain("\"days\":1");

    localStorage.clear();
    unmount();
    act(() => void addSprite("b", 100, 100));

    expect(localStorage.getItem(TIP_STORAGE_KEY)).toBeNull();
  });
});
