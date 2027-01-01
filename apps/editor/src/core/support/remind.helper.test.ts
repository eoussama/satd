import type { IToastRecording } from "../../test/toasts.ts";
import type { ITipRecord } from "../types/support.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { recordToasts } from "../../test/toasts.ts";
import { REMINDER_PART } from "../consts/part.const.ts";
import { TIP_STORAGE_KEY } from "../consts/storage.const.ts";
import { NEW_TIP_RECORD, TIP_DAYS, TIP_DURATION, TIP_LOOK, TIP_PATIENCE, TIP_PAUSE, TIP_REST, TIP_USES } from "../consts/support.const.ts";
import * as toastHelper from "../toast/toast.helper.ts";
import { toDay } from "./due.helper.ts";
import { remind } from "./remind.helper.ts";
import { noteTip } from "./tip.helper.ts";



/**
 * @description
 * A day at noon, where the user is
 */
const NOON = new Date(2027, 0, 10, 12).getTime();

/**
 * @description
 * What is known once the editor was of use
 */
const USED: ITipRecord = { ...NEW_TIP_RECORD, day: toDay(NOON), days: TIP_DAYS, uses: TIP_USES };

let recording: IToastRecording;

/**
 * @description
 * Have the browser keep something of the use of the editor
 *
 * @param record - What
 */
function keep(record: ITipRecord): void {
  localStorage.setItem(TIP_STORAGE_KEY, JSON.stringify({ version: 1, ...record }));
}

/**
 * @description
 * Read what the browser keeps of it
 *
 * @returns What it does
 */
function read(): unknown {
  return JSON.parse(localStorage.getItem(TIP_STORAGE_KEY) ?? "null");
}

describe("the reminder that a tip can be left", () => {
  beforeEach(() => {
    recording = recordToasts();
    vi.useFakeTimers({ now: NOON });
    vi.spyOn(document, "hasFocus").mockReturnValue(true);
    keep(USED);
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.advanceTimersByTime(TIP_PATIENCE);
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    recording.stop();
  });

  it("should come once nothing was pressed for a moment, say what it is about, stay a good while, and be noted as shown", () => {
    remind();
    vi.advanceTimersByTime(TIP_REST - 1);

    expect(recording.toasts).toEqual([]);

    vi.advanceTimersByTime(TIP_LOOK);

    expect(recording.toasts.map(({ description, type, timeout, actionProps, data }) => [description, type, timeout, actionProps?.children, data?.other?.label])).toEqual([
      ["SATD is free. If it saves you time, you can leave a tip.", "info", TIP_DURATION, "Leave a tip", "Don't remind me"],
    ]);
    expect(read()).toEqual({ version: 1, ...USED, shownAt: NOON + TIP_REST });

    vi.advanceTimersByTime(TIP_PATIENCE);

    expect(recording.toasts).toHaveLength(1);
  });

  it("should wait for as long as something else goes on, and not come anymore where that takes too long", () => {
    remind();
    useDialogStore.getState().openPreview();
    vi.advanceTimersByTime(TIP_PATIENCE - 10_000);
    useDialogStore.getState().closePreview();

    expect(recording.toasts).toEqual([]);

    vi.advanceTimersByTime(TIP_LOOK);

    expect(recording.toasts).toHaveLength(1);

    keep(USED);
    remind();
    useDialogStore.getState().openPreview();
    vi.advanceTimersByTime(TIP_PATIENCE + TIP_LOOK);
    useDialogStore.getState().closePreview();
    vi.advanceTimersByTime(TIP_PATIENCE);

    expect(recording.toasts).toHaveLength(1);
    expect(read()).toEqual({ version: 1, ...USED });
  });

  it("should be looked for anew, and once, when it is asked for again meanwhile", () => {
    remind();
    useDialogStore.getState().openPreview();
    vi.advanceTimersByTime(TIP_PATIENCE - TIP_LOOK);
    remind();

    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(TIP_PATIENCE - TIP_LOOK);
    useDialogStore.getState().closePreview();
    vi.advanceTimersByTime(TIP_LOOK);

    expect(recording.toasts).toHaveLength(1);
  });

  it("should not come where another window showed it meanwhile, or has the answer", () => {
    for (const record of [{ ...USED, shownAt: NOON }, { ...USED, tippedAt: NOON }, { ...USED, isOff: true }]) {
      keep(USED);
      remind();
      keep(record);
      vi.advanceTimersByTime(TIP_PATIENCE);

      expect(recording.toasts).toEqual([]);
      expect(read()).toEqual({ version: 1, ...record });
    }
  });

  it("should not come where the browser does not keep that it did", () => {
    const text = localStorage.getItem(TIP_STORAGE_KEY);

    vi.stubGlobal("localStorage", {
      getItem: () => text,
      setItem: () => {
        throw new DOMException("No", "QuotaExceededError");
      },
    });
    remind();
    vi.advanceTimersByTime(TIP_PATIENCE);

    expect(recording.toasts).toEqual([]);
  });

  it("should let go of it as the clock is set back or forward while it waits", () => {
    for (const time of [NOON - TIP_PAUSE, NOON + TIP_PAUSE]) {
      vi.setSystemTime(NOON);
      remind();
      useDialogStore.getState().openPreview();
      vi.setSystemTime(time);
      vi.advanceTimersByTime(TIP_LOOK);
      useDialogStore.getState().closePreview();
      vi.advanceTimersByTime(TIP_PATIENCE);

      expect(recording.toasts).toEqual([]);
    }
  });

  it("should open the page for a tip, and have that noted", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);

    remind();
    vi.advanceTimersByTime(TIP_REST);
    recording.toasts[0]?.actionProps?.onClick();

    expect(open).toHaveBeenCalledExactlyOnceWith("https://to.ouss.es/tip", "_blank", "noreferrer");
    expect(read()).toMatchObject({ isOff: false, tippedAt: Date.now() });
  });

  it("should go, and not be waited for anymore, once somebody follows another way to leave a tip", async () => {
    const dismiss = vi.spyOn(toastHelper, "dismissToast");

    await REMINDER_PART.load();
    remind();
    vi.advanceTimersByTime(TIP_REST);
    noteTip();

    expect(dismiss).toHaveBeenCalledExactlyOnceWith(recording.toasts[0]?.id);

    keep(USED);
    remind();
    noteTip();

    expect(vi.getTimerCount()).toBe(0);
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it("should go as somebody opens something that takes all of the editor, and count as shown", () => {
    const dismiss = vi.spyOn(toastHelper, "dismissToast");
    const { closePreview, goTour, openPreview } = useDialogStore.getState();

    for (const open of [openPreview, () => goTour(0)]) {
      dismiss.mockClear();
      keep(USED);
      remind();
      vi.advanceTimersByTime(TIP_REST);

      expect(dismiss).not.toHaveBeenCalled();

      open();

      expect(dismiss).toHaveBeenCalledExactlyOnceWith(recording.toasts.at(-1)?.id);
      expect(read()).toMatchObject({ shownAt: Date.now(), tippedAt: null, isOff: false });

      closePreview();
      goTour(null);
    }

    expect(recording.toasts).toHaveLength(2);
  });

  it("should never come again for somebody who says so", () => {
    remind();
    vi.advanceTimersByTime(TIP_REST);
    recording.toasts[0]?.data?.other?.run();

    expect(read()).toMatchObject({ isOff: true, tippedAt: null });

    vi.setSystemTime(NOON + 10 * TIP_PAUSE);
    remind();
    vi.advanceTimersByTime(TIP_PATIENCE);

    expect(recording.toasts).toHaveLength(1);
  });

  it("should go once another window has the answer, and stay for anything else that is kept", () => {
    const dismiss = vi.spyOn(toastHelper, "dismissToast");

    remind();
    vi.advanceTimersByTime(TIP_REST);

    const shownAt = Date.now();

    window.dispatchEvent(new StorageEvent("storage", { key: TIP_STORAGE_KEY }));
    window.dispatchEvent(new StorageEvent("storage", { key: "satd.settings" }));

    expect(dismiss).not.toHaveBeenCalled();

    keep({ ...USED, shownAt, tippedAt: shownAt + 1000 });
    window.dispatchEvent(new StorageEvent("storage", { key: TIP_STORAGE_KEY }));
    window.dispatchEvent(new StorageEvent("storage", { key: TIP_STORAGE_KEY }));

    expect(dismiss).toHaveBeenCalledExactlyOnceWith(recording.toasts[0]?.id);
  });
});
