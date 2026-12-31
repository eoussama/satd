import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FAILURE_WAIT } from "../consts/loading.const.ts";
import { EMPTY_STORAGE_KEY } from "../consts/storage.const.ts";
import { keepProjects, watchProject } from "../project/autosave.helper.ts";
import { goOnKeeping, loadAgain, loadEmpty } from "./failure.helper.ts";



vi.mock("../project/autosave.helper.ts", () => ({ keepProjects: vi.fn(async () => {}), watchProject: vi.fn(() => () => {}) }));

const reload = vi.fn();

describe("what goes on once the editor failed", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("location", { reload });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("should keep the projects as the editor did, until it is stopped", () => {
    const stop = vi.fn();

    vi.mocked(watchProject).mockReturnValueOnce(stop);
    goOnKeeping()();

    expect(watchProject).toHaveBeenCalledOnce();
    expect(stop).toHaveBeenCalledOnce();
  });

  it("should throw nothing where that fails too", () => {
    vi.mocked(watchProject).mockImplementationOnce(() => {
      throw new Error("No store");
    });

    expect(() => goOnKeeping()()).not.toThrow();
  });

  it("should load the page once the projects are kept, and not before", async () => {
    let keep: () => void = () => {};

    vi.mocked(keepProjects).mockReturnValueOnce(new Promise(resolve => void (keep = resolve)));

    const loading = loadAgain();

    await vi.advanceTimersByTimeAsync(FAILURE_WAIT - 1);

    expect(reload).not.toHaveBeenCalled();

    keep();
    await loading;

    expect(reload).toHaveBeenCalledOnce();
  });

  it("should load it all the same where they cannot be kept, or the browser does not answer", async () => {
    vi.mocked(keepProjects).mockRejectedValueOnce(new Error("No store"));
    await loadAgain();

    expect(reload).toHaveBeenCalledOnce();

    vi.mocked(keepProjects).mockReturnValueOnce(new Promise(() => {}));
    void loadAgain();
    await vi.advanceTimersByTimeAsync(FAILURE_WAIT);

    expect(reload).toHaveBeenCalledTimes(2);
  });

  it("should have this window alone open with an empty project where that is asked for", async () => {
    await loadEmpty();

    expect(keepProjects).toHaveBeenCalledOnce();
    expect(reload).toHaveBeenCalledOnce();
    expect(sessionStorage.getItem(EMPTY_STORAGE_KEY)).toBe("true");
    expect(localStorage.getItem(EMPTY_STORAGE_KEY)).toBeNull();

    sessionStorage.clear();
  });
});
