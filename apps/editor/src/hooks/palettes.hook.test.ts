import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PALETTES_PART } from "../core/consts/part.const.ts";
import { changePalette } from "../core/palette/change.helper.ts";
import { watchPalettes } from "../core/palette/watch.helper.ts";
import { usePalettes } from "./palettes.hook.ts";



const stop = vi.fn();

vi.mock("../core/palette/watch.helper.ts", () => ({ watchPalettes: vi.fn(() => stop) }));

describe("usePalettes", () => {
  afterEach(() => vi.clearAllMocks());

  it("should keep the palettes and the projects one for as long as the editor shows, once what does it is there", async () => {
    const { unmount } = renderHook(() => usePalettes());

    expect(watchPalettes).not.toHaveBeenCalled();

    const [, part] = await PALETTES_PART.load();

    // Whoever asked for it to change a palette is not before that: an undo of the change is to be heard of.
    expect(watchPalettes).toHaveBeenCalledOnce();
    expect(part?.changePalette).toBe(changePalette);
    expect(stop).not.toHaveBeenCalled();

    unmount();

    expect(stop).toHaveBeenCalledOnce();
  });

  it("should not begin once the editor is gone", async () => {
    const { unmount } = renderHook(() => usePalettes());

    unmount();
    await PALETTES_PART.load();
    await Promise.resolve();

    expect(watchPalettes).not.toHaveBeenCalled();
  });
});
