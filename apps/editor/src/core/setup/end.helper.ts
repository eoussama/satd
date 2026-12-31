import { useDialogStore } from "../../state/dialog.state.ts";
import { TOUR_PART } from "../consts/part.const.ts";
import { isCovered } from "../dialog/dialog.helper.ts";
import { isUntouched } from "../tabs/show.helper.ts";
import { findCanvas } from "../utils/focus.ts";
import { isFirstUse } from "./setup.helper.ts";



/**
 * @description
 * Begin the tour after the setup of a first use. It is loaded by then, unless the line is slow: it begins as it arrives then, where nobody did anything yet.
 * Nothing is said where it cannot be loaded, since nobody asked for it.
 */
function followWithTour(): void {
  const { goTour } = useDialogStore.getState();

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
