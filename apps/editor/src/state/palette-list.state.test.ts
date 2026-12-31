import { beforeEach, describe, expect, it } from "vitest";

import { usePaletteListStore } from "./palette-list.state.ts";



describe("the store of the list of palettes", () => {
  beforeEach(() => {
    usePaletteListStore.setState({ opened: new Set(), renaming: null, page: null });
  });

  it("should open a palette and close it, and leave the others as they are", () => {
    const { fold } = usePaletteListStore.getState();

    fold("shop", true);
    fold("bank", true);
    fold("shop", false);

    expect([...usePaletteListStore.getState().opened]).toEqual(["bank"]);
  });

  it("should open the palette of a color whose page is opened, and leave it open once that is closed", () => {
    const { show } = usePaletteListStore.getState();
    const page = { palette: "shop", color: "gold", fresh: null };

    show(page);
    expect(usePaletteListStore.getState()).toMatchObject({ page, opened: new Set(["shop"]) });

    show(null);
    expect(usePaletteListStore.getState()).toMatchObject({ page: null, opened: new Set(["shop"]) });
  });

  it("should give a name to one palette at a time, until it is done with that", () => {
    const { rename } = usePaletteListStore.getState();

    rename({ id: "shop", mergeKey: "add-palette-1" });
    rename({ id: "bank", mergeKey: null });
    expect(usePaletteListStore.getState().renaming).toEqual({ id: "bank", mergeKey: null });

    rename(null);
    expect(usePaletteListStore.getState().renaming).toBeNull();
  });
});
