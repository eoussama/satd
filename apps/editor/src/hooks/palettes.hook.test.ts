import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { watchPalettes } from "../core/palette/watch.helper.ts";
import { usePalettes } from "./palettes.hook.ts";



const stop = vi.fn();

vi.mock("../core/palette/watch.helper.ts", () => ({ watchPalettes: vi.fn(() => stop) }));

describe("usePalettes", () => {
  it("should keep the palettes and the projects one for as long as the editor shows", () => {
    const { unmount } = renderHook(() => usePalettes());

    expect(watchPalettes).toHaveBeenCalledOnce();
    expect(stop).not.toHaveBeenCalled();

    unmount();

    expect(stop).toHaveBeenCalledOnce();
  });
});
