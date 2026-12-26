import { describe, expect, it } from "vitest";

import { useModelStore } from "./model.state.ts";



describe("the store of what models are called", () => {
  it("should know no name until the game's are taken, and then the ones that were taken last", () => {
    expect(useModelStore.getState().names.size).toBe(0);

    useModelStore.getState().take(new Map([[1500, "crate"]]));
    useModelStore.getState().take(new Map([[1501, "bush"]]));

    expect([...useModelStore.getState().names]).toEqual([[1501, "bush"]]);
  });

  it("should have the catalog once it is taken, and keep it beside the names of the game", () => {
    const find = (): null => null;

    useModelStore.setState(useModelStore.getInitialState(), true);

    expect(useModelStore.getState().find).toBeNull();

    useModelStore.getState().know(find);
    useModelStore.getState().take(new Map([[1500, "crate"]]));

    expect(useModelStore.getState().find).toBe(find);
  });
});
