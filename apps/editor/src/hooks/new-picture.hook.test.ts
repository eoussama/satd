import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { keepNewPicture, takeNewPicture } from "../core/background/new-picture.helper.ts";
import { closeDatabase } from "../core/storage/database.helper.ts";
import { createFakeIndexedDb } from "../test/indexeddb.ts";
import { useNewPicture } from "./new-picture.hook.ts";



const PICTURE = { name: "server.png", type: "image/png", bytes: Uint8Array.from([137, 80, 78, 71]) };

describe("the picture of the user's own for new projects, where it is chosen", () => {
  beforeEach(() => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);

    let count = 0;

    vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:${++count}`);
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should not be known at first, and be none where the browser has none", async () => {
    const { result } = renderHook(useNewPicture);

    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBeNull());
  });

  it("should be the one the browser keeps, with a place the page has it from, and follow it as it is changed and let go of", async () => {
    const { result } = renderHook(useNewPicture);

    await waitFor(() => expect(result.current).toBeNull());
    await act(async () => void await keepNewPicture(PICTURE));
    await waitFor(() => expect(result.current).toEqual({ name: "server.png", url: "blob:1" }));
    await act(async () => void await keepNewPicture({ ...PICTURE, name: "other.png" }));
    await waitFor(() => expect(result.current).toEqual({ name: "other.png", url: "blob:2" }));
    await act(async () => void await takeNewPicture());
    await waitFor(() => expect(result.current).toBeNull());

    expect(vi.mocked(URL.revokeObjectURL).mock.calls).toEqual([["blob:1"], ["blob:2"]]);
  });

  it("should let go of that place as it is shown no longer", async () => {
    await keepNewPicture(PICTURE);

    const { result, unmount } = renderHook(useNewPicture);

    await waitFor(() => expect(result.current?.name).toBe("server.png"));
    unmount();

    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:1");
  });
});
