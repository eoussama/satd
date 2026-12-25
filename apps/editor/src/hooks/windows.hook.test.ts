import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { watchWindows } from "../core/project/handover.helper.ts";
import { useWindows } from "./windows.hook.ts";



const stop = vi.fn();

vi.mock("../core/project/handover.helper.ts", () => ({ watchWindows: vi.fn(() => stop) }));

describe("useWindows", () => {
  it("should live beside the other windows for as long as the editor shows", () => {
    const { unmount } = renderHook(() => useWindows());

    expect(watchWindows).toHaveBeenCalledOnce();
    expect(stop).not.toHaveBeenCalled();

    unmount();

    expect(stop).toHaveBeenCalledOnce();
  });
});
