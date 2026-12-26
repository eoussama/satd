import type { IAskedToast } from "../../test/toasts.ts";
import type { TWindowNote } from "../types/window.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { FakeLocks } from "../../test/locks.ts";
import { recordToasts } from "../../test/toasts.ts";
import { FakeChannel, openOtherWindow } from "../../test/windows.ts";
import { HANDOVER_WAIT, PROJECT_LOCK_PREFIX, WINDOW_CHANNEL } from "../consts/window.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EWindowMessage } from "../enums/window-message.enum.ts";
import { closeChannel, WINDOW_ID } from "./channel.helper.ts";
import { claimProject, takeProject } from "./claim.helper.ts";
import { isHeld, releaseProject } from "./hold.helper.ts";



let locks: FakeLocks;
let toasts: Array<IAskedToast> = [];
let stop: () => void = () => {};

/**
 * @description
 * Answer a window that asks for a project the way the one that has it does
 *
 * @param isKept - Whether everything the other window had was kept
 * @returns What it says to what it hears
 */
function answers(isKept: boolean): (note: TWindowNote) => TWindowNote | null {
  return note => note.kind === EWindowMessage.ASK ? { kind: EWindowMessage.ANSWER, project: note.project, to: note.from, isKept } : null;
}

describe("a project another window may have", () => {
  beforeEach(() => {
    locks = new FakeLocks();
    vi.stubGlobal("navigator", { locks });
    vi.stubGlobal("BroadcastChannel", FakeChannel);
    ({ toasts, stop } = recordToasts());
  });

  afterEach(() => {
    stop();
    releaseProject("one");
    closeChannel();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("should be had without a word when no other window has it", async () => {
    expect(await claimProject("one", "Hud")).toBe(true);
    expect(useDialogStore.getState().question).toBeNull();
    expect(isHeld("one")).toBe(true);
  });

  it("should be asked about when another window has it, and stay there when the answer is no", async () => {
    locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}one`);

    const claiming = claimProject("one", "Hud");

    await vi.waitFor(() => expect(useDialogStore.getState().question).toMatchObject({ title: "Hud is open in another window", confirm: "Go on here" }));
    useDialogStore.getState().answer(EAnswer.CANCEL);

    expect(await claiming).toBe(false);
    expect(isHeld("one")).toBe(false);
  });

  it("should be taken over once the other window has kept what it had", async () => {
    const other = openOtherWindow(WINDOW_CHANNEL, answers(true));

    locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}one`);

    const claiming = claimProject("one", "Hud");

    await vi.waitFor(() => expect(useDialogStore.getState().question).not.toBeNull());
    useDialogStore.getState().answer(EAnswer.CONFIRM);

    expect(await claiming).toBe(true);
    expect(other.heard).toEqual([{ kind: EWindowMessage.ASK, project: "one", from: WINDOW_ID }]);
    expect(isHeld("one")).toBe(true);
    other.close();
  });

  it("should stay with a window whose changes could not be kept, and say why", async () => {
    const other = openOtherWindow(WINDOW_CHANNEL, answers(false));

    locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}one`);

    expect(await takeProject("one", "Hud")).toBe(false);
    expect(isHeld("one")).toBe(false);
    expect(toasts[0]?.description).toBe("Hud stays in the other window. Its last changes could not be kept there: go to that window and save them to a file first.");
    other.close();
  });

  it("should be taken over from a window that does not answer, once it was waited for", async () => {
    vi.useFakeTimers();
    locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}one`);

    const taking = takeProject("one", "Hud");

    await vi.advanceTimersByTimeAsync(HANDOVER_WAIT - 1);
    expect(isHeld("one")).toBe(false);
    await vi.advanceTimersByTimeAsync(2);

    expect(await taking).toBe(true);
    expect(isHeld("one")).toBe(true);
  });
});
