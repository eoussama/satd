import type { TNullable } from "@eoussama/core";

import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { TAB_MIN_WIDTH } from "../consts/tab.const.ts";
import { findCanvas } from "../utils/focus.ts";
import { closeTab } from "./closing.helper.ts";
import { goToTab } from "./going.helper.ts";
import { toTabId } from "./mark.helper.ts";



/**
 * @description
 * Find the tab something of the strip is in
 *
 * @param target - What was pressed, or has the focus
 * @returns The element of the tab, or null when it is in none
 */
export function findTab(target: TNullable<EventTarget>): TNullable<HTMLElement> {
  return target instanceof Element ? target.closest<HTMLElement>("[data-tab]") : null;
}

/**
 * @description
 * Turn the name of a project into a field on its tab, which is gone to first. One another window has is not renamed here.
 *
 * @param id - The id of the project
 * @returns A promise that settles once the field is there, or the project cannot be shown
 */
export async function renameTab(id: string): Promise<void> {
  if (await goToTab(id) && useProjectStore.getState().away === null) {
    useTabsStore.getState().rename(true);
  }
}

/**
 * @description
 * Close a tab from the keyboard while it has the focus, which goes to the tab that is in its place then, to the one before the last, and to the canvas once there is no strip
 *
 * @param id - The id of the project
 * @returns A promise that settles once the tab is closed, or is to stay
 */
export async function closeFocused(id: string): Promise<void> {
  const index = useTabsStore.getState().tabs.findIndex(tab => tab.id === id);

  if (await closeTab(id)) {
    const { tabs } = useTabsStore.getState();
    const heir = tabs[Math.min(index, tabs.length - 1)];

    (document.getElementById(toTabId(heir?.id ?? "")) ?? findCanvas())?.focus();
  }
}

/**
 * @description
 * Bring the tab that is on into view, with a part of the ones beside it, so that it shows that there are more
 *
 * @param scroller - What the strip scrolls in
 */
export function revealTab(scroller: HTMLElement): void {
  const { tabs } = useTabsStore.getState();
  const { id } = useProjectStore.getState();
  const width = scroller.scrollWidth / tabs.length;
  const left = tabs.findIndex(tab => tab.id === id) * width;
  const peek = TAB_MIN_WIDTH / 2;

  scroller.scrollLeft = Math.min(left - peek, Math.max(scroller.scrollLeft, left + width + peek - scroller.clientWidth));
}
