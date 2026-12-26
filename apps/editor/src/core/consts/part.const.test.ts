import { afterEach, describe, expect, it, vi } from "vitest";

import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import * as parts from "./part.const.ts";



describe("the parts of the editor that are not loaded with it", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should all be loaded ahead, each once", () => {
    const { PARTS, ...each } = parts;

    expect(new Set(PARTS)).toEqual(new Set(Object.values(each)));
    expect(PARTS).toHaveLength(Object.keys(each).length);
  });

  it("should not have the field of the text without what keeps the text, and have it once that is there", async () => {
    const error = new PartError(EPartFailure.UNREACHED);

    vi.spyOn(window, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    vi.spyOn(parts.ENGINE_PART, "load").mockResolvedValueOnce([error, null]);

    expect((await parts.TEXT_PART.load())[0]?.message).toBe(error.message);
    expect(parts.TEXT_PART.get()).toBeNull();

    await parts.TEXT_PART.load();

    expect(parts.TEXT_PART.get()?.default).toBeDefined();
    expect(parts.ENGINE_PART.get()).not.toBeNull();
  });
});
