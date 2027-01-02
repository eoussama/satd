import { useDialogStore } from "../../state/dialog.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { TOUR_PART } from "../consts/part.const.ts";
import { SETUP_STORAGE_KEY } from "../consts/storage.const.ts";
import { isCovered } from "../dialog/dialog.helper.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EStorageArea } from "../enums/storage-area.enum.ts";
import { showStart } from "../project/session.helper.ts";
import { isAtStart } from "../start/shown.helper.ts";
import { removeStorage } from "../storage/storage.helper.ts";
import { isUntouched } from "../tabs/show.helper.ts";
import { findCanvas } from "../utils/focus.ts";
import { isFirstUse } from "./setup.helper.ts";



/**
 * @description
 * Take note of it as the setup closes, whatever closes it, as the command menu, the settings and the preview do too: it was answered, and a reload asks nothing any more.
 * After that of a first use the start page shows, where nobody did anything yet and nothing else is open.
 *
 * @returns Stops watching for it
 */
export function watchSetup(): () => void {
  return useDialogStore.subscribe((state, before) => {
    if (before.dialog === EDialog.SETUP && state.dialog !== EDialog.SETUP) {
      const isFirst = isFirstUse();

      removeStorage(SETUP_STORAGE_KEY, EStorageArea.WINDOW);

      if (isFirst && isUntouched() && !isCovered(state)) {
        showStart(useProjectStore.getState().id);
      }
    }
  });
}

/**
 * @description
 * Begin the tour after the setup of a first use. It is about what a project shows, so it waits for one to be begun on the start page.
 * It is loaded by then, unless the line is slow: it begins as it arrives then, where nobody did anything yet.
 * Nothing is said where it cannot be loaded, since nobody asked for it.
 */
function followWithTour(): void {
  const { goTour } = useDialogStore.getState();

  if (isAtStart()) {
    const stop = useTabsStore.subscribe(() => {
      if (!isAtStart()) {
        stop();
        // The canvas takes the keys once it is there, and the card after it.
        requestAnimationFrame(() => requestAnimationFrame(followWithTour));
      }
    });

    return;
  }

  if (TOUR_PART.get() !== null) {
    goTour(0);

    return;
  }

  void TOUR_PART.load().then(([error]) => {
    if (error === null && isUntouched() && !isCovered(useDialogStore.getState())) {
      goTour(0);
    }
  });
}

/**
 * @description
 * End the setup. What was chosen is in force already, and stays. Whoever went through it on a first use is shown around next.
 *
 * @param isThrough - Whether the user went to its end, and did not skip it
 */
export function endSetup(isThrough: boolean): void {
  const isShownAround = isThrough && isFirstUse();

  useDialogStore.getState().closeDialog();

  if (isShownAround) {
    followWithTour();
  }
}

/**
 * @description
 * End the tour, at its last step or before it, and give the canvas the keys
 */
export function endTour(): void {
  useDialogStore.getState().goTour(null);
  findCanvas()?.focus({ preventScroll: true });
}
