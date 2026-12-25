import type { TDialog } from "../enums/dialog.enum.ts";

import { useDialogStore } from "../../state/dialog.state.ts";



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
