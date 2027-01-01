import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { recordToasts } from "../../test/toasts.ts";
import { REMINDER_PART } from "../consts/part.const.ts";
import { TIP_STORAGE_KEY } from "../consts/storage.const.ts";
import { NEW_TIP_RECORD, TIP_DAYS, TIP_USES } from "../consts/support.const.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { showNewProject } from "../project/session.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { toDay } from "./due.helper.ts";
import { noteUse, watchDays } from "./use.helper.ts";



/**
 * @description
 * A day at noon, where the user is
 */
const NOON = new Date(2027, 0, 10, 12);

/**
 * @description
 * Read what the browser keeps of the use of the editor
 *
 * @returns What was counted, or null when nothing was
 */
function read(): unknown {
  return JSON.parse(localStorage.getItem(TIP_STORAGE_KEY) ?? "null");
}

describe("the use of the editor", () => {
  beforeEach(() => void vi.useFakeTimers({ now: NOON }));

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("should count what is taken out of it, with the day", () => {
    noteUse();
    noteUse();

    expect(read()).toMatchObject({ version: 1, days: 1, day: toDay(NOON.getTime()), uses: 2 });
  });

  it("should have somebody reminded of a tip after it once it was of use on enough days and often enough, and not before", async () => {
    const reminder = { endReminder: vi.fn(), remind: vi.fn() };
    const load = vi.spyOn(REMINDER_PART, "load").mockResolvedValue([null, reminder]);

    for (let index = 1; index < TIP_DAYS; index++) {
      noteUse();
      vi.setSystemTime(new Date(2027, 0, 10 + index, 12));
    }

    expect(load).not.toHaveBeenCalled();

    noteUse();
    await vi.advanceTimersByTimeAsync(0);

    expect(reminder.remind).toHaveBeenCalledOnce();
  });

  it("should say nothing where the reminder cannot be loaded", async () => {
    const recording = recordToasts();

    vi.spyOn(REMINDER_PART, "load").mockResolvedValue([new PartError(EPartFailure.UNREACHED), null]);
    localStorage.setItem(TIP_STORAGE_KEY, JSON.stringify({ version: 1, ...NEW_TIP_RECORD, day: toDay(NOON.getTime()), days: TIP_DAYS, uses: TIP_USES }));
    noteUse();
    await vi.advanceTimersByTimeAsync(0);

    expect(recording.toasts).toEqual([]);

    recording.stop();
  });

  it("should count a day once the document changes on it, and not while the editor is only open or something is selected", () => {
    const stop = watchDays();

    useDocumentStore.getState().select([]);

    expect(read()).toBeNull();

    addSprite("a", 100, 100, 40, 40);

    expect(read()).toMatchObject({ days: 1, day: toDay(NOON.getTime()), uses: 0 });

    stop();
  });

  it("should not count a day on which somebody only goes from one project to another", () => {
    const stop = watchDays();
    const { id } = useProjectStore.getState();

    addSprite("a", 100, 100, 40, 40);

    expect(read()).toMatchObject({ days: 1 });

    vi.setSystemTime(new Date(2027, 0, 11, 12));
    showNewProject("other", "Other");
    void goToTab(id);

    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);
    expect(read()).toMatchObject({ days: 1 });

    addSprite("b", 100, 100, 40, 40);

    expect(read()).toMatchObject({ days: 2 });

    stop();
  });

  it("should ask the browser for it once a day, however often the document changes, and count the next day in a window that stays open", () => {
    const stop = watchDays();

    addSprite("a", 100, 100, 40, 40);
    localStorage.clear();
    addSprite("b", 100, 100, 40, 40);

    expect(read()).toBeNull();

    noteUse();
    vi.setSystemTime(new Date(2027, 0, 11, 0, 1));
    addSprite("c", 100, 100, 40, 40);

    expect(read()).toMatchObject({ days: 2, uses: 1 });

    stop();
    vi.setSystemTime(new Date(2027, 0, 12, 12));
    addSprite("d", 100, 100, 40, 40);

    expect(read()).toMatchObject({ days: 2 });
  });
});
