import type { TNullable } from "@eoussama/core";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { REMINDER_PART } from "../consts/part.const.ts";
import { countDay, countUse, isReminderDue, toDay } from "./due.helper.ts";
import { changeTip } from "./storage.helper.ts";



/**
 * @description
 * Count that something was taken out of the editor: Pawn code that was copied or downloaded, or a project that was saved as a file.
 * It is counted in this browser alone. Once the editor was of use often enough, somebody is reminded after it that a tip can be left,
 * and that is the only time they are. Nothing is said where the reminder cannot be loaded.
 */
export function noteUse(): void {
  const now = Date.now();
  const record = changeTip(kept => countUse(kept, now));

  if (record !== null && isReminderDue(record, now)) {
    void REMINDER_PART.load().then(([, reminder]) => reminder?.remind());
  }
}

/**
 * @description
 * Count the days the editor is used on, each as the document changes for the first time on it: a window that is only open is not used,
 * nor is one in which somebody only looks at another project.
 * While something is dragged the document changes with every move of the pointer, so what was counted is asked of the browser once a day.
 *
 * @returns Stops the counting
 */
export function watchDays(): () => void {
  let counted: TNullable<number> = null;
  let shown = useProjectStore.getState().id;

  return useDocumentStore.subscribe(({ history }, { history: before }) => {
    const { id } = useProjectStore.getState();
    const isOther = id !== shown;

    shown = id;

    if (isOther || history === before) {
      return;
    }

    const now = Date.now();
    const today = toDay(now);

    if (today !== counted) {
      counted = today;
      changeTip(record => countDay(record, now));
    }
  });
}
