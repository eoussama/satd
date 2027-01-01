import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { TIP_STORAGE_KEY } from "../consts/storage.const.ts";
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

  afterEach(() => void vi.useRealTimers());

  it("should count what is taken out of it, with the day", () => {
    noteUse();
    noteUse();

    expect(read()).toMatchObject({ version: 1, days: 1, day: toDay(NOON.getTime()), uses: 2 });
  });

  it("should count a day once the document changes on it, and not while the editor is only open or something is selected", () => {
    const stop = watchDays();

    useDocumentStore.getState().select([]);

    expect(read()).toBeNull();

    addSprite("a", 100, 100, 40, 40);

    expect(read()).toMatchObject({ days: 1, day: toDay(NOON.getTime()), uses: 0 });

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
