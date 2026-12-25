import { describe, expect, it } from "vitest";

import { useModelStore } from "./model.state.ts";



describe("the store of what the game calls its models", () => {
  it("should know no name until the game's are taken, and then the ones that were taken last", () => {
    expect(useModelStore.getState().names.size).toBe(0);

    useModelStore.getState().take(new Map([[1500, "crate"]]));
    useModelStore.getState().take(new Map([[1501, "bush"]]));

    expect([...useModelStore.getState().names]).toEqual([[1501, "bush"]]);
  });
});
