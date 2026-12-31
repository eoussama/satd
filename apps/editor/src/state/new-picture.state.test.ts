import { describe, expect, it } from "vitest";

import { useNewPictureStore } from "./new-picture.state.ts";



describe("the state of the picture for new projects", () => {
  it("should tell of each change of it", () => {
    const { change, turn } = useNewPictureStore.getState();

    change();
    change();

    expect(useNewPictureStore.getState().turn).toBe(turn + 2);
  });
});
