import { afterEach, describe, expect, it, vi } from "vitest";

import { usePrefabStore } from "../../state/prefab.state.ts";
import { recordToasts } from "../../test/toasts.ts";
import { PREFAB_IMPORT_PART } from "../consts/part.const.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { takePrefabText } from "./take.helper.ts";



describe("taking in the prefabs of a text", () => {
  afterEach(() => vi.restoreAllMocks());

  it("should load what does so, which says what is wrong with the text", async () => {
    const { toasts, stop } = recordToasts();

    await takePrefabText("{}", "button.tdp");
    stop();

    expect(PREFAB_IMPORT_PART.get()).not.toBeNull();
    expect(toasts.map(toast => toast.description)).toEqual([expect.stringMatching(/^No prefab was taken from button\.tdp\. /)]);
    expect(usePrefabStore.getState().prefabs).toHaveLength(0);
  });

  it("should say so where that cannot be loaded", async () => {
    const { toasts, stop } = recordToasts();

    vi.spyOn(PREFAB_IMPORT_PART, "load").mockResolvedValue([new PartError(EPartFailure.UNREACHED), null]);
    await takePrefabText("{}", "button.tdp");
    stop();

    expect(toasts.map(toast => toast.description)).toEqual([expect.stringMatching(/^What takes prefabs in could not be loaded\. /)]);
  });
});
