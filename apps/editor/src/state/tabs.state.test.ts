import type { ITab } from "../core/types/tab.type.ts";

import { describe, expect, it, vi } from "vitest";
import { CLOSED_TABS_KEPT } from "../core/consts/tab.const.ts";
import { useProjectStore } from "./project.state.ts";
import { useTabsStore } from "./tabs.state.ts";



/**
 * @description
 * Make a tab nobody has gone to yet
 *
 * @param id - The id of its project, which it is called by too
 * @returns The tab
 */
function createTab(id: string): ITab {
  return { id, name: id, work: null, isBehind: false, isAway: false, isNew: false, isPinned: false };
}

describe("the tabs store", () => {
  it("should start with the project the editor starts with, and none that was closed", () => {
    const { closed, going, renaming, tabs } = useTabsStore.getState();

    expect(tabs).toEqual([{ id: useProjectStore.getState().id, name: "Untitled", work: null, isBehind: false, isAway: false, isNew: true, isPinned: false }]);
    expect(closed).toEqual([]);
    expect(going).toBeNull();
    expect(renaming).toBe(false);
  });

  it("should take something else of one tab, and leave the others as they are", () => {
    const [first, second] = [createTab("one"), createTab("two")];

    useTabsStore.getState().arrange([first, second]);
    useTabsStore.getState().change("two", { isAway: true });

    expect(useTabsStore.getState().tabs[0]).toBe(first);
    expect(useTabsStore.getState().tabs[1]).toEqual({ ...second, isAway: true });
  });

  it("should tell nobody of a change of a tab that is not there", () => {
    const listener = vi.fn();
    const stop = useTabsStore.subscribe(listener);

    useTabsStore.getState().change("none", { isAway: true });
    stop();

    expect(listener).not.toHaveBeenCalled();
  });

  it("should let go of the tabs that were closed the longest ago, once there are many", () => {
    useTabsStore.getState().shelve(Array.from({ length: CLOSED_TABS_KEPT + 2 }, (_, index) => ({ id: `${index}`, name: "", work: null, index: 0, keptAt: 0 })));

    expect(useTabsStore.getState().closed).toHaveLength(CLOSED_TABS_KEPT);
    expect(useTabsStore.getState().closed[0]?.id).toBe("2");
  });

  it("should tell of a project being read, and of a name being typed, only as they change", () => {
    const listener = vi.fn();
    const stop = useTabsStore.subscribe(listener);

    useTabsStore.getState().go("one");
    useTabsStore.getState().go("one");
    useTabsStore.getState().rename(true);
    useTabsStore.getState().rename(true);
    stop();

    expect(listener).toHaveBeenCalledTimes(2);
    expect(useTabsStore.getState()).toMatchObject({ going: "one", renaming: true });
  });
});
