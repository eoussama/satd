import type { TDialog } from "../enums/dialog.enum.ts";
import type { IDialogState } from "../types/state/dialog-state.type.ts";

import { useDialogStore } from "../../state/dialog.state.ts";



/**
 * @description
 * Check if anything lies over the editor that takes the keys and the pointer: the preview, the settings, a dialog, the command menu or a question
 *
 * @param state - What the editor shows over itself
 * @returns True if anything does, false otherwise
 */
export function isCovered(state: IDialogState): boolean {
  const { customs, dialog, menu, preview, question, settings } = state;

  return customs || menu || preview || settings || dialog !== null || question !== null;
}

/**
 * @description
 * Check if one of the dialogs that export and import is open
 *
 * @param dialog - Which dialog
 * @returns True if it is, false otherwise
 */
export function isDialogOpen(dialog: TDialog): boolean {
  return useDialogStore.getState().dialog === dialog;
}

/**
 * @description
 * Open one of the dialogs that export and import, or close it when it is open
 *
 * @param dialog - Which dialog
 */
export function toggleDialog(dialog: TDialog): void {
  const { openDialog, closeDialog } = useDialogStore.getState();

  if (isDialogOpen(dialog)) {
    closeDialog();
  }
  else {
    openDialog(dialog);
  }
}
