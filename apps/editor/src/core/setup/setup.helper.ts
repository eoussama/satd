import { useDialogStore } from "../../state/dialog.state.ts";
import { SETUP_PART, TEMPLATES_PART, TOUR_PART } from "../consts/part.const.ts";
import { STORAGE_PREFIX } from "../consts/storage-prefix.const.ts";
import { SETUP_STORAGE_KEY } from "../consts/storage.const.ts";
import { isCovered } from "../dialog/dialog.helper.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EStorageArea } from "../enums/storage-area.enum.ts";
import { isLinked } from "../link/address.helper.ts";
import { listStorage, readStorage, removeStorage, writeStorage } from "../storage/storage.helper.ts";
import { isUntouched } from "../tabs/show.helper.ts";



/**
 * @description
 * Check if the setup that is open came by itself on a first use, and was not asked for: the window keeps that it does
 *
 * @returns True if it did, false otherwise
 */
export function isFirstUse(): boolean {
  return readStorage(SETUP_STORAGE_KEY, value => value === true, EStorageArea.WINDOW);
}

/**
 * @description
 * What the browser keeps where the first thing anybody did with the editor was to open a link: how it is to start is asked another time then
 */
const LATER = "later";

/**
 * @description
 * Check if the browser was never used with the editor before, but for the screens of links it opened
 *
 * @returns True if it was not, false otherwise
 */
function isNew(): boolean {
  return listStorage(STORAGE_PREFIX).length === 0 || readStorage(SETUP_STORAGE_KEY, value => value === LATER);
}

/**
 * @description
 * Check if this window is one the editor asks in how it is to start, since the browser was never used with it: nothing of the editor's is kept there.
 * It has to be asked before anything of the editor is written, which the first look at it does already, so nobody who was here before is ever asked.
 * The window keeps that it asks until it was answered, so a reload in the middle asks again, and another window that is opened meanwhile does not.
 * A browser that keeps nothing is told by that, which it does not keep: it would be asked each time.
 * Whoever opens a link for the first thing came to see a screen, which shows right away. They are asked the next time.
 *
 * @returns True if it is to be asked here, false otherwise
 */
export function isSetupDue(): boolean {
  if (!isFirstUse() && !isNew()) {
    return false;
  }

  if (isLinked()) {
    writeStorage(SETUP_STORAGE_KEY, LATER);

    return false;
  }

  removeStorage(SETUP_STORAGE_KEY);

  return isFirstUse() || writeStorage(SETUP_STORAGE_KEY, true, EStorageArea.WINDOW);
}

/**
 * @description
 * Ask how the editor is to start, once what asks it is loaded. On a slow line that can be after the editor shows: it is asked then
 * only while nobody did anything yet, and not at all from there on. What cannot be loaded is not said, since nobody asked for it, and is asked for again after a reload.
 *
 * @param isLate - Tells whether the editor shows already
 * @returns A promise that settles once it is asked, or is not going to be
 */
export async function offerSetup(isLate: () => boolean): Promise<void> {
  const [error] = await SETUP_PART.load();

  if (error !== null) {
    return;
  }

  if (isLate() && (!isUntouched() || isCovered(useDialogStore.getState()))) {
    removeStorage(SETUP_STORAGE_KEY, EStorageArea.WINDOW);
  }
  else {
    useDialogStore.getState().openDialog(EDialog.SETUP);
    // They come right after: the start page with the templates, and the tour of a project.
    void TEMPLATES_PART.load();
    void TOUR_PART.load();
  }
}
