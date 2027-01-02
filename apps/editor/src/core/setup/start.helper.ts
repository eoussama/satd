import { t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { SETUP_PART, TOUR_PART } from "../consts/part.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { leaveStart } from "../start/leave.helper.ts";



/**
 * @description
 * Start the setup because the user asked for it, over whatever project there is. The tour does not follow it, as it can be asked for by itself,
 * and one that is under way is over with that.
 *
 * @returns A promise that settles once the setup is open, or it was said that it could not be loaded
 */
export async function startSetup(): Promise<void> {
  if (await askForPart(SETUP_PART, t("setup.theSetup"), () => void startSetup()) !== null) {
    const { goTour, openDialog } = useDialogStore.getState();

    goTour(null);
    openDialog(EDialog.SETUP);
  }
}

/**
 * @description
 * Start the tour because the user asked for it, at its first step wherever it is, and close the settings, which it may be asked for from
 *
 * @returns A promise that settles once the first card shows, or it was said that it could not be loaded
 */
export async function startTour(): Promise<void> {
  if (await askForPart(TOUR_PART, t("setup.theTour"), () => void startTour()) !== null) {
    const { closeSettings, goTour } = useDialogStore.getState();

    closeSettings();
    // It is about what a project shows.
    leaveStart();
    // One that is under way is over with that, and begins with the focus again.
    goTour(null);
    goTour(0);
  }
}
