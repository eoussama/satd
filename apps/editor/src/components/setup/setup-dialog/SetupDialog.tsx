import type { JSX } from "react";

import { t } from "@satd/language";
import { awaitFocus, findLastFocus } from "../../../core/command-menu/field.helper.ts";
import { SETUP_PART } from "../../../core/consts/part.const.ts";
import { isCovered } from "../../../core/dialog/dialog.helper.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { findCanvas } from "../../../core/utils/focus.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Dialog, DialogContent } from "../../ui/dialog.tsx";



/**
 * @description
 * Find what has the focus once the dialog closes: what takes its place, as another dialog and the tour do by themselves, or else the canvas.
 * What opened in its place has only this dialog to give the focus back to, which is gone by then: the canvas has it after that as well.
 *
 * @returns The canvas, or false to leave the focus to what takes it
 */
function findNext(): HTMLElement | false | null {
  const state = useDialogStore.getState();
  const canvas = findCanvas();
  // What had it before is asked for all the same, or the dialog after this one would take it for its own.
  const isTaken = findLastFocus() === false;

  if (isCovered(state) && canvas !== null) {
    awaitFocus(canvas);
  }

  return isTaken || isCovered(state) || state.tour !== null ? false : canvas;
}

/**
 * @description
 * The dialog that asks how the editor is to start. What lies over the editor is half as strong as behind any other dialog:
 * what is chosen is in force at once, and the editor behind it is where that is seen. Escape closes it, and a click outside does not:
 * it comes by itself only once, and is not to be lost by a slip. It has no button at its corner, since the one that skips it says so in a word.
 * The canvas has the focus after it, or the first card of the tour: on a first use nothing had it before.
 *
 * @returns The rendered dialog, or nothing while it is closed
 */
function SetupDialog(): JSX.Element {
  const open = useDialogStore(state => state.dialog === EDialog.SETUP);

  return (
    <Dialog open={open} disablePointerDismissal onOpenChange={next => !next && useDialogStore.getState().closeDialog()}>
      <DialogContent
        initialFocus={findFirstFocus}
        finalFocus={findNext}
        showCloseButton={false}
        overlayClassName="bg-veil/[50%]"
        className="flex h-145 max-sm:h-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[35rem]"
      >
        <LoadedPart part={SETUP_PART} what={t("setup.setupDialog.theSetup")} props={{}} />
      </DialogContent>
    </Dialog>
  );
}

export default SetupDialog;
