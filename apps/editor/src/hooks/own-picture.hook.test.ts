import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { closeDatabase } from "../core/storage/database.helper.ts";
import { writePicture } from "../core/storage/pictures.helper.ts";
import { usePictureStore } from "../state/picture.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { createFakeIndexedDb } from "../test/indexeddb.ts";
import { useOwnPicture } from "./own-picture.hook.ts";



const PICTURE = { name: "server.png", type: "image/png", bytes: Uint8Array.from([137, 80, 78, 71]) };

describe("whether the project has a picture of the user's own", () => {
  beforeEach(() => vi.stubGlobal("indexedDB", createFakeIndexedDb().factory));

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be known of the project that is on, and go with what is kept for it", async () => {
    await writePicture("one", PICTURE);
    useProjectStore.setState({ id: "one" });

    const { result } = renderHook(useOwnPicture);

    expect(result.current).toBe(false);
    await waitFor(() => expect(result.current).toBe(true));

    act(() => useProjectStore.setState({ id: "two" }));

    expect(result.current).toBe(false);

    await writePicture("two", PICTURE);
    act(() => usePictureStore.getState().show({ name: "server.png", width: 1, height: 1, image: {} as CanvasImageSource }));

    await waitFor(() => expect(result.current).toBe(true));
  });
});
