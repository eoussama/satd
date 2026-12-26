import type { IAskedToast } from "../../test/toasts.ts";
import type { TPartFailure } from "../enums/part-failure.enum.ts";
import type { IPart } from "../types/part.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { recordToasts } from "../../test/toasts.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { askForPart } from "./ask.helper.ts";
import { reloadIntoUpdate } from "./worker.helper.ts";



let toasts: Array<IAskedToast>;
let stop: () => void;

vi.mock("./worker.helper.ts", () => ({ reloadIntoUpdate: vi.fn(async () => {}) }));

/**
 * @description
 * Make a part that cannot be loaded
 *
 * @param failure - Why
 * @returns The part
 */
function createMissing(failure: TPartFailure): IPart<object> {
  return { arrival: new Promise(() => {}), get: () => null, load: async () => [new PartError(failure), null] };
}

describe("a part of the editor something is done with", () => {
  beforeEach(() => {
    ({ toasts, stop } = recordToasts());
  });

  afterEach(() => stop());

  it("should be handed over once it is loaded, with nothing said", async () => {
    const loaded = { write: () => {} };

    expect(await askForPart({ arrival: Promise.resolve(loaded), get: () => null, load: async () => [null, loaded] }, "The Pawn export")).toBe(loaded);
    expect(toasts).toEqual([]);
  });

  it("should be said to be missing when it could not be loaded, and why", async () => {
    expect(await askForPart(createMissing(EPartFailure.UNREACHED), "The Pawn export")).toBeNull();
    expect(toasts.map(toast => [toast.description, toast.type, toast.actionProps])).toEqual([["The Pawn export could not be loaded. Check the connection and try again.", "error", undefined]]);
  });

  it("should offer to reload once a new version of the editor took its place", async () => {
    expect(await askForPart(createMissing(EPartFailure.REPLACED), "The Pawn export")).toBeNull();

    const [toast] = toasts;

    expect(toast?.actionProps?.children).toBe("Reload");

    toast?.actionProps?.onClick();

    expect(reloadIntoUpdate).toHaveBeenCalledOnce();
  });

  it("should be tried again from what says so, where there is a way to and it is of use", async () => {
    const retry = vi.fn();

    await askForPart(createMissing(EPartFailure.UNREACHED), "The game view", retry);
    await askForPart(createMissing(EPartFailure.HELD), "The game view", retry);

    expect(toasts.map(toast => [toast.description, toast.actionProps?.children])).toEqual([
      ["The game view could not be loaded. Check the connection and try again.", "Try again"],
      ["The game view could not be loaded. Reload SATD to try again: your project is kept.", "Reload"],
    ]);

    toasts[0]?.actionProps?.onClick();

    expect(retry).toHaveBeenCalledOnce();
  });
});
