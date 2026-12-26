import { EFont } from "@satd/model";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useMenuStore } from "../../state/menu.state.ts";
import { useModelStore } from "../../state/model.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { countSteps, findRow, readTextDraw } from "../../test/menu.ts";
import { listModelItems, listModels, listSpriteItems, listSprites, remember, requestLibraries } from "./library.helper.ts";



describe("the models and the textures in the command menu", () => {
  beforeEach(() => useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 700 }));

  it("should make a list once for as long as what it is made of is the same", () => {
    let part = {};
    const make = vi.fn(() => []);
    const read = remember(() => [part], make);

    expect(read()).toBe(read());
    expect(make).toHaveBeenCalledTimes(1);

    part = {};
    read();

    expect(make).toHaveBeenCalledTimes(2);
  });

  it("should put a model on the canvas as one step, painted only when it is a vehicle", () => {
    findRow(listModelItems(), "model:560").run?.();

    expect(readTextDraw()).toMatchObject({ font: EFont.PREVIEW, preview: { model: 560, vehicleColors: [3, 1] } });
    expect(countSteps()).toBe(1);
    expect(useDocumentStore.getState().selection).toHaveLength(1);

    findRow(listModelItems(), "model:101").run?.();

    expect(readTextDraw("TextDraw2").preview).toMatchObject({ model: 101, vehicleColors: [-1, -1] });
  });

  it("should put a texture on the canvas as one step", () => {
    findRow(listSpriteItems(), "sprite:LD_BEAT:chit").run?.();

    expect(readTextDraw()).toMatchObject({ font: EFont.SPRITE, text: "LD_BEAT:chit" });
    expect(countSteps()).toBe(1);
  });

  it("should have what the user's own game calls the others", () => {
    expect(listModels().some(model => model.id === 1337)).toBe(false);

    useModelStore.getState().take(new Map([[1337, "binnt07_la"]]));

    expect(listModels().find(model => model.id === 1337)?.name).toBe("binnt07_la");
  });

  it("should have the textures of the user's own game first, each once whatever its letter case", () => {
    const { length } = listSprites();

    useMenuStore.getState().know(["ld_beat:chit", "my_txd:logo"]);

    expect(listSprites().slice(0, 2)).toEqual(["ld_beat:chit", "my_txd:logo"]);
    expect(listSprites()).not.toContain("LD_BEAT:chit");
    expect(listSprites()).toHaveLength(length + 1);
  });

  it("should ask for nothing while no game is known", async () => {
    await requestLibraries();

    expect(useMenuStore.getState().sprites).toEqual([]);
  });
});
