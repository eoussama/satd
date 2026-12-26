import type { ITab } from "../types/tab.type.ts";

import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { keepTabs } from "./record.helper.ts";



/**
 * @description
 * Check if the tab of a project is pinned: it stands before those that are not, and nothing closes it until it is unpinned
 *
 * @param id - The id of the project, which is the one that is on unless given
 * @returns True if it is, false otherwise
 */
export function isPinned(id: string = useProjectStore.getState().id): boolean {
  return useTabsStore.getState().tabs.some(tab => tab.id === id && tab.isPinned);
}

/**
 * @description
 * Tell between which places of the strip a tab can be put: a pinned one among the pinned, and any other behind them
 *
 * @param id - The id of its project
 * @returns The first place and the last, each as how many tabs stand before it
 */
export function readZone(id: string): readonly [first: number, last: number] {
  const { tabs } = useTabsStore.getState();
  const pinned = tabs.filter(tab => tab.isPinned).length;

  return isPinned(id) ? [0, pinned - 1] : [pinned, tabs.length - 1];
}

/**
 * @description
 * Put a tab at another place of the strip, as near to it as its zone has one
 *
 * @param id - The id of its project
 * @param index - How many tabs stand before it from then on
 */
export function moveTab(id: string, index: number): void {
  const { arrange, tabs } = useTabsStore.getState();
  const tab = tabs.find(candidate => candidate.id === id);
  const [first, last] = readZone(id);
  const place = Math.min(last, Math.max(first, index));

  if (tab !== undefined && tabs[place] !== tab) {
    arrange(tabs.filter(other => other !== tab).toSpliced(place, 0, tab));
    keepTabs();
  }
}

/**
 * @description
 * Pin the tab of a project, which goes behind those that were pinned before it, or unpin it, which leaves it the first of the others
 *
 * @param id - The id of the project
 * @param isPinned - Whether it is pinned from then on
 */
export function pinTab(id: string, isPinned: boolean): void {
  const { arrange, tabs } = useTabsStore.getState();
  const tab = tabs.find(candidate => candidate.id === id);

  if (tab !== undefined && tab.isPinned !== isPinned) {
    const others = tabs.filter(other => other !== tab);
    const changed: ITab = { ...tab, isPinned };

    arrange(others.toSpliced(others.filter(other => other.isPinned).length, 0, changed));
    keepTabs();
  }
}
