import type { IAskedToast } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { recordToasts } from "../../test/toasts.ts";
import { PartError } from "../errors/part.error.ts";
import { askForPart } from "./ask.helper.ts";
import { reloadIntoUpdate } from "./worker.helper.ts";



let toasts: Array<IAskedToast>;
let stop: () => void;

vi.mock("./worker.helper.ts", () => ({ reloadIntoUpdate: vi.fn(async () => {}) }));

describe("a part of the editor something is done with", () => {
  beforeEach(() => {
    ({ toasts, stop } = recordToasts());
  });

  afterEach(() => stop());

  it("should be handed over once it is loaded, with nothing said", async () => {
    const loaded = { write: () => {} };

    expect(await askForPart({ get: () => null, load: async () => [null, loaded] }, "The Pawn export")).toBe(loaded);
    expect(toasts).toEqual([]);
  });

  it("should be said to be missing when it could not be loaded, and why", async () => {
    expect(await askForPart({ get: () => null, load: async () => [new PartError(false), null] }, "The Pawn export")).toBeNull();
    expect(toasts.map(toast => [toast.description, toast.type, toast.actionProps])).toEqual([["The Pawn export could not be loaded. Check the connection and try again.", "error", undefined]]);
  });

  it("should offer to reload once a new version of the editor took its place", async () => {
    expect(await askForPart({ get: () => null, load: async () => [new PartError(true), null] }, "The Pawn export")).toBeNull();

    const [toast] = toasts;

    expect(toast?.actionProps?.children).toBe("Reload");

    toast?.actionProps?.onClick();

    expect(reloadIntoUpdate).toHaveBeenCalledOnce();
  });
});
