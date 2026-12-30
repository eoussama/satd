import { describe, expect, it, vi } from "vitest";

import { makePrefab } from "../test/prefabs.ts";
import { usePrefabStore } from "./prefab.state.ts";



/**
 * @description
 * List the prefabs of the store
 *
 * @returns Their ids, in the order they are listed in
 */
function ids(): Array<string> {
  return usePrefabStore.getState().prefabs.map(({ id }) => id);
}

describe("the store of the prefabs", () => {
  it("should list them by their names", () => {
    const { put } = usePrefabStore.getState();

    put(makePrefab("p1", "Shop"));
    put(makePrefab("p2", "Button"));
    put(makePrefab("p3", "Card"));

    expect(ids()).toEqual(["p2", "p3", "p1"]);
  });

  it("should have one in place of what was known of it", () => {
    const { put } = usePrefabStore.getState();

    put(makePrefab("p1", "Shop"));
    put(makePrefab("p1", "Store"));

    expect(usePrefabStore.getState().prefabs.map(({ document }) => document.name)).toEqual(["Store"]);
  });

  it("should know which cannot be read, until one can or it is gone", () => {
    const { fail, forget, put } = usePrefabStore.getState();

    put(makePrefab("p1"));
    fail("p1");
    fail("p2");

    expect(ids()).toEqual([]);
    expect([...usePrefabStore.getState().unread]).toEqual(["p1", "p2"]);

    put(makePrefab("p1"));
    forget("p2");

    expect(ids()).toEqual(["p1"]);
    expect(usePrefabStore.getState().unread.size).toBe(0);
  });

  it("should tell nobody of one that is forgotten and was not known", () => {
    const listener = vi.fn();
    const stop = usePrefabStore.subscribe(listener);

    usePrefabStore.getState().forget("p1");
    stop();

    expect(listener).not.toHaveBeenCalled();
  });
});
