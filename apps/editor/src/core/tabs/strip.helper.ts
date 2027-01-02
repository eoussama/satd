import type { TNullable } from "@eoussama/core";

import { t } from "@satd/language";
import { useAnnounceStore } from "../../state/announce.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { TAB_MIN_WIDTH } from "../consts/tab.const.ts";
import { isAtStart } from "../start/shown.helper.ts";
import { getWay } from "../utils/direction.ts";
import { findCanvas } from "../utils/focus.ts";
import { closeTab } from "./closing.helper.ts";
import { goToTab } from "./going.helper.ts";
import { toTabId } from "./mark.helper.ts";
import { isPinned } from "./pin.helper.ts";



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
 * Turn the name of a project into a field on its tab, which is gone to first. One another window has is not renamed here, and neither is one nobody began yet.
 *
 * @param id - The id of the project
 * @returns A promise that settles once the field is there, or the project cannot be shown
 */
export async function renameTab(id: string): Promise<void> {
  if (await goToTab(id) && useProjectStore.getState().away === null && !isAtStart()) {
    useTabsStore.getState().rename(true);
  }
}

/**
 * @description
 * Close a tab from the keyboard while it has the focus, which goes to the tab that is in its place then, or to the one before the last.
 * One that is pinned stays, which a screen reader is told.
 *
 * @param id - The id of the project
 * @returns A promise that settles once the tab is closed, or is to stay
 */
export async function closeFocused(id: string): Promise<void> {
  const index = useTabsStore.getState().tabs.findIndex(tab => tab.id === id);

  if (isPinned(id)) {
    useAnnounceStore.getState().say(t("common.itIsPinnedUnpinItFirst"));
  }
  else if (await closeTab(id)) {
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
  const { id } = useProjectStore.getState();
  const tabs = [...scroller.querySelectorAll<HTMLElement>("[data-tab]")];
  const place = tabs.findIndex(tab => tab.dataset.tab === id);
  const width = tabs[place]?.offsetWidth ?? 0;
  // It is counted by those before it: the one that is on stays at an edge of the strip rather than leave it, and says it is there.
  const left = tabs.slice(0, Math.max(0, place)).reduce((sum, tab) => sum + tab.offsetWidth, 0);
  const peek = TAB_MIN_WIDTH / 2;

  // Where the editor runs to the left, the strip starts at its right edge, and is scrolled below zero from there.
  scroller.scrollLeft = getWay() * Math.min(left - peek, Math.max(getWay() * scroller.scrollLeft, left + width + peek - scroller.clientWidth));
}
