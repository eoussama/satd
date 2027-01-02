import type { TNullable } from "@eoussama/core";

import type { ITab, ITabRecord, ITabsRecord } from "../types/tab.type.ts";

import { isObject } from "@eoussama/core";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { PROJECT_STORAGE_KEY, TABS_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { EStorageArea } from "../enums/storage-area.enum.ts";
import { isFileBehind, isProjectKept } from "../project/snapshot.helper.ts";
import { readStorage, writeStorage } from "../storage/storage.helper.ts";
import { findWork } from "./work.helper.ts";



/**
 * @description
 * What the browser kept of a window that had no tabs yet, or that it kept nothing of
 */
const NONE: ITabsRecord = { tabs: [], closed: [] };

/**
 * @description
 * Read a list from what the browser kept, leaving out what cannot be read, and each thing after the first of its id
 *
 * @param value - What the browser kept
 * @param read - Reads one thing of it, or gives null when it is none
 * @returns The list, which is empty when the value is none
 */
function readList<T extends { readonly id: string }>(value: unknown, read: (item: Readonly<Record<string, unknown>>) => TNullable<T>): ReadonlyArray<T> {
  const items = Array.isArray(value) ? value.map((item: unknown) => isObject(item) ? read(item) : null).filter(item => item !== null) : [];

  return Array.from(new Map(items.toReversed().map(item => [item.id, item])).values()).toReversed();
}

/**
 * @description
 * Read the tabs of a window from what the browser kept, which is not trusted: whatever of it is no tab is left out, and the pinned ones come first
 *
 * @param value - What the browser kept
 * @returns The tabs, or null when nothing was kept of any
 */
export function parseTabs(value: unknown): TNullable<ITabsRecord> {
  if (!isObject(value)) {
    return null;
  }

  return {
    tabs: readList(value.tabs, ({ id, isAway, isBehind, isNew, isPinned, isStart, name }) =>
      typeof id === "string" && id !== "" && typeof name === "string" ? { id, name, isAway: isAway === true, isBehind: isBehind === true, isNew: isNew === true, isPinned: isPinned === true, ...isStart === true && isNew === true && { isStart } } : null).toSorted((first, second) => Number(second.isPinned) - Number(first.isPinned)),
    closed: readList(value.closed, ({ id, index, name }) =>
      typeof id === "string" && id !== "" && typeof name === "string" && Number.isInteger(index) ? { id, name, index: Math.max(0, Number(index)) } : null),
  };
}

/**
 * @description
 * Read the tabs the window was last left with, or those of the window that was used last for one that opens anew
 *
 * @returns The tabs, none in a browser that kept nothing of any
 */
export function readTabs(): ITabsRecord {
  return readStorage(TABS_STORAGE_KEY, parseTabs, EStorageArea.WINDOW) ?? readStorage(TABS_STORAGE_KEY, parseTabs) ?? NONE;
}

/**
 * @description
 * Tell what the browser is to keep of a tab. What the window has of its project says more than what was known before it was read.
 *
 * @param tab - The tab
 * @returns What to keep of it
 */
function toRecord(tab: ITab): ITabRecord {
  const { id, isAway, isBehind, isNew, isPinned, isStart, name } = tab;
  const start = isStart === true ? { isStart } : {};
  const work = findWork(id);

  return work === null
    ? { id, isAway, isBehind, isNew, isPinned, name, ...start }
    : { id, isAway: work.project.away !== null, isBehind: isFileBehind(work), isNew: !isProjectKept(id), isPinned, name: work.document.history.present.state.name, ...start };
}

/**
 * @description
 * Have the browser keep which projects are open, in the order of their tabs, which of them is on and which were closed, so that the window
 * has them back after a reload and the next one opens with them. It is asked for as any of it changes, and as the window is left.
 */
export function keepTabs(): void {
  const { closed, tabs } = useTabsStore.getState();
  const { id } = useProjectStore.getState();
  const record: ITabsRecord = { tabs: tabs.map(toRecord), closed: closed.map(({ id: other, index, name }) => ({ id: other, index, name })) };

  for (const area of Object.values(EStorageArea)) {
    writeStorage(TABS_STORAGE_KEY, record, area);
    writeStorage(PROJECT_STORAGE_KEY, id, area);
  }
}
