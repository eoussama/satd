import { createDocument } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CLEANING_DELAY, CLEANING_START } from "../consts/cleaning.const.ts";
import { CLEANING_PART } from "../consts/part.const.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { createProject } from "../project/project.helper.ts";
import { cleanSoon, holdUntilGone, isCleaningPaused, pauseCleaning, watchLeftovers } from "./clean.helper.ts";
import { listProjectUses } from "./uses.helper.ts";



const clean = vi.fn(async () => [null, { count: 0, bytes: 0 }] as const);

describe("when the storage is cleaned", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.spyOn(CLEANING_PART, "load").mockResolvedValue([null, { cleanStorage: clean } as unknown as NonNullable<ReturnType<typeof CLEANING_PART.get>>]);
    clean.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("should be in a while, once for several things that are let go of", async () => {
    cleanSoon();
    await vi.advanceTimersByTimeAsync(CLEANING_DELAY - 1);
    cleanSoon();
    await vi.advanceTimersByTimeAsync(CLEANING_DELAY - 1);

    expect(clean).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(CLEANING_DELAY);

    expect(clean).toHaveBeenCalledOnce();
  });

  it("should be a while after the editor opened, and not once it is gone", async () => {
    const stop = watchLeftovers();

    await vi.advanceTimersByTimeAsync(CLEANING_START);

    expect(clean).toHaveBeenCalledOnce();

    cleanSoon();
    stop();
    await vi.advanceTimersByTimeAsync(CLEANING_DELAY * 10);

    expect(clean).toHaveBeenCalledOnce();
  });

  it("should be once what was held can no longer be brought back, and once what was being taken in is there", async () => {
    const letGo = holdUntilGone(listProjectUses(createProject(createDocument({ name: "Hud" }))));
    const goOn = pauseCleaning();

    await vi.advanceTimersByTimeAsync(CLEANING_DELAY * 2);

    expect(clean).not.toHaveBeenCalled();
    expect(isCleaningPaused()).toBe(true);

    letGo();
    goOn();
    await vi.advanceTimersByTimeAsync(CLEANING_DELAY);

    expect(clean).toHaveBeenCalledOnce();
    expect(isCleaningPaused()).toBe(false);
  });

  it("should be another time where what does it cannot be loaded, without a word", async () => {
    vi.mocked(CLEANING_PART.load).mockResolvedValueOnce([new PartError(EPartFailure.UNREACHED), null]);
    cleanSoon();
    await vi.advanceTimersByTimeAsync(CLEANING_DELAY);

    expect(clean).not.toHaveBeenCalled();
  });
});
