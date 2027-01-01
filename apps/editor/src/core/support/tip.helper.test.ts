import type { IToastRecording } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { recordToasts } from "../../test/toasts.ts";
import { TIP_STORAGE_KEY } from "../consts/storage.const.ts";
import { leaveTip } from "./tip.helper.ts";



let recording: IToastRecording;

describe("leaving a tip", () => {
  beforeEach(() => {
    recording = recordToasts();
    vi.useFakeTimers({ now: 1_800_000_000_000 });
  });

  afterEach(() => {
    recording.stop();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("should open the page for it in a tab of its own, and be noted in the browser", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);

    leaveTip();

    expect(open).toHaveBeenCalledExactlyOnceWith("https://to.ouss.es/tip", "_blank", "noreferrer");
    expect(JSON.parse(localStorage.getItem(TIP_STORAGE_KEY) ?? "")).toMatchObject({ version: 1, tippedAt: 1_800_000_000_000 });
  });

  it("should say that there is no network where there is none, and be noted nowhere", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);

    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    leaveTip();

    expect(open).not.toHaveBeenCalled();
    expect(recording.toasts).toHaveLength(1);
    expect(localStorage.getItem(TIP_STORAGE_KEY)).toBeNull();
  });
});
