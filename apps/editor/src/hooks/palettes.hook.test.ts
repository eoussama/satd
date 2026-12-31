import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PALETTES_PART } from "../core/consts/part.const.ts";
import { watchPalettes } from "../core/palette/watch.helper.ts";
import { usePalettes } from "./palettes.hook.ts";



const stop = vi.fn();

vi.mock("../core/palette/watch.helper.ts", () => ({ watchPalettes: vi.fn(() => stop) }));

describe("usePalettes", () => {
  afterEach(() => vi.clearAllMocks());

  it("should keep the palettes and the projects one for as long as the editor shows, once what does it is there", async () => {
    const { unmount } = renderHook(() => usePalettes());

    expect(watchPalettes).not.toHaveBeenCalled();

    await PALETTES_PART.load();
    await vi.waitFor(() => expect(watchPalettes).toHaveBeenCalledOnce());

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
