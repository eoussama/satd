import type { JSX } from "react";

import { PAWN_IMPORT_PART } from "../../../core/consts/part.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.tsx";



/**
 * @description
 * The dialog TextDraws are read from Pawn code in, over the editor. The code stays when the dialog is closed,
 * and is there when it opens again, until it is imported. Escape, the button at its corner and a click outside it close it.
 *
 * @returns The rendered dialog, or nothing while it is closed
 */
function ImportDialog(): JSX.Element {
  const open = useDialogStore(state => state.dialog === EDialog.IMPORT_PAWN);

  return (
    <Dialog open={open} onOpenChange={next => !next && useDialogStore.getState().closeDialog()}>
      <DialogContent initialFocus={findFirstFocus} className="flex h-[46rem] max-h-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(68rem,calc(100%-2rem))]">
        <div className="flex h-12 shrink-0 flex-col justify-center border-b pr-12 pl-4">
          <DialogTitle>Import from Pawn</DialogTitle>
          <DialogDescription className="truncate text-xs">The TextDraws a script creates, for SA-MP or open.mp, from its code.</DialogDescription>
        </div>

        <LoadedPart part={PAWN_IMPORT_PART} what="The import" props={{}} />
      </DialogContent>
    </Dialog>
  );
}

export default ImportDialog;
