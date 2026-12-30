import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { watchLibrary } from "../core/prefab/library.helper.ts";
import { usePrefabs } from "./prefabs.hook.ts";



const stop = vi.fn();

vi.mock("../core/prefab/library.helper.ts", () => ({ watchLibrary: vi.fn(() => stop) }));

describe("usePrefabs", () => {
  it("should know the prefabs of the browser for as long as the editor shows", () => {
    const { unmount } = renderHook(() => usePrefabs());

    expect(watchLibrary).toHaveBeenCalledOnce();
    expect(stop).not.toHaveBeenCalled();

    unmount();

    expect(stop).toHaveBeenCalledOnce();
  });
});
