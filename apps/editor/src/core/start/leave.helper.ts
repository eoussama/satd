import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { keepTabs } from "../tabs/record.helper.ts";
import { findCanvas } from "../utils/focus.ts";
import { isAtStart } from "./shown.helper.ts";



/**
 * @description
 * Put the start page away, for the project under it to show as it is. Nothing happens where it does not show.
 */
export function leaveStart(): void {
  if (isAtStart()) {
    useTabsStore.getState().change(useProjectStore.getState().id, { isStart: undefined });
    keepTabs();
  }
}

/**
 * @description
 * Begin the empty project the start page lies over, and give the canvas the keys
 */
export function beginEmpty(): void {
  leaveStart();
  // The canvas is there once the page is gone, which React sees to first.
  requestAnimationFrame(() => findCanvas()?.focus({ preventScroll: true }));
}

/**
 * @description
 * Put the start page away as soon as anything is in the project under it, whatever put it there, such as something that is pasted or a script that is imported
 *
 * @returns Stops watching for it
 */
export function watchStart(): () => void {
  return useDocumentStore.subscribe(({ history: { past, present } }) => {
    if (past.length + present.state.textdraws.length > 0) {
      leaveStart();
    }
  });
}
