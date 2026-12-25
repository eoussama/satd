import { describe, expect, it } from "vitest";

import { createCustom } from "../test/custom.ts";
import { useCustomStore } from "./custom.state.ts";



/**
 * @description
 * List the custom models the store has
 *
 * @returns Their numbers
 */
function models(): Array<number> {
  return useCustomStore.getState().customs.map(custom => custom.model);
}

describe("the store of the custom models", () => {
  it("should hold the ones of the project that is open, from the lowest number up", () => {
    useCustomStore.getState().open([createCustom(20001, 7), createCustom(-2000)]);
    expect(models()).toEqual([-2000, 20001]);

    useCustomStore.getState().open([]);
    expect(models()).toEqual([]);
  });

  it("should take one in under its number, in place of the one that has it", () => {
    const { put } = useCustomStore.getState();

    put(createCustom(20001, 7));
    put(createCustom(-2000));
    put(createCustom(20001, 9));

    expect(models()).toEqual([-2000, 20001]);
    expect(useCustomStore.getState().customs[1]?.base).toBe(9);
  });

  it("should hold how each stands, and forget it once the model is another or gone", () => {
    const { open, put, remove, settle } = useCustomStore.getState();
    const settled = (): Array<number> => [...useCustomStore.getState().statuses.keys()];

    open([createCustom(-2000), createCustom(-2001)]);
    settle([-2000, -2001, -2002].map(model => ({ model, isMissing: true, problem: null })));
    expect(settled()).toEqual([-2000, -2001]);

    put(createCustom(-2000, 1501));
    expect(settled()).toEqual([-2001]);

    remove(-2001);
    expect(models()).toEqual([-2000]);
    expect(settled()).toEqual([]);
  });
});
