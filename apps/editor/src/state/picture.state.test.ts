import { describe, expect, it, vi } from "vitest";

import { usePictureStore } from "./picture.state.ts";



const PICTURE = { name: "server.png", width: 1920, height: 1080, image: {} as CanvasImageSource };

describe("the picture store", () => {
  it("should start with no picture", () => {
    expect(usePictureStore.getState().picture).toBeNull();
  });

  it("should take the picture the project is laid over, and that it has none", () => {
    usePictureStore.getState().show(PICTURE);

    expect(usePictureStore.getState().picture).toBe(PICTURE);

    usePictureStore.getState().show(null);

    expect(usePictureStore.getState().picture).toBeNull();
  });

  it("should tell no listener of the picture it already has", () => {
    usePictureStore.getState().show(PICTURE);

    const listener = vi.fn();
    const unsubscribe = usePictureStore.subscribe(listener);

    usePictureStore.getState().show(PICTURE);
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });
});
