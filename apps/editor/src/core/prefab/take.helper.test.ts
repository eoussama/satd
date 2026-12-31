import type { IToastRecording } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { recordToasts } from "../../test/toasts.ts";
import { PREFAB_IMPORT_PART } from "../consts/part.const.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { takePrefabText } from "./take.helper.ts";



let toasts: IToastRecording;

describe("prefabs that come as a text", () => {
  beforeEach(() => {
    toasts = recordToasts();
  });

  afterEach(() => {
    toasts.stop();
    vi.restoreAllMocks();
  });

  it("should be taken in once what does that is there, which says what is wrong with the text", async () => {
    expect(await takePrefabText("{}", "x.tdp")).toEqual([]);
    expect(toasts.toasts.map(({ description }) => description)).toEqual(["No prefab was taken from x.tdp. There are no SATD prefabs in it, or a part of them is missing."]);
  });

  it("should not be taken where that could not be loaded, which is said with the way to try again", async () => {
    const load = vi.spyOn(PREFAB_IMPORT_PART, "load").mockResolvedValueOnce([new PartError(EPartFailure.UNREACHED), null]);

    expect(await takePrefabText("{}", "x.tdp")).toEqual([]);
    expect(toasts.toasts[0]?.description).toMatch(/^What takes prefabs in could not be loaded\. ./);
    expect(load).toHaveBeenCalledOnce();
  });
});
