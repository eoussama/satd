import type { JSX } from "react";

import { PAWN_EXPORT_PART } from "../../../core/consts/part.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.tsx";



/**
 * @description
 * The dialog the project is written as Pawn code in, over the editor. What it holds is made when it opens:
 * no code is written behind a closed dialog. Escape, the button at its corner and a click outside it close it.
 *
 * @returns The rendered dialog, or nothing while it is closed
 */
function PawnDialog(): JSX.Element {
  const open = useDialogStore(state => state.dialog === EDialog.EXPORT_PAWN);

  return (
    <Dialog open={open} onOpenChange={next => !next && useDialogStore.getState().closeDialog()}>
      <DialogContent initialFocus={findFirstFocus} className="flex h-[46rem] max-h-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(68rem,calc(100%-2rem))]">
        <div className="flex h-12 shrink-0 flex-col justify-center border-b pr-12 pl-4">
          <DialogTitle>Export to Pawn</DialogTitle>
          <DialogDescription className="truncate text-xs">The code a script makes these TextDraws with. How it is written is kept with the project.</DialogDescription>
        </div>

        <LoadedPart part={PAWN_EXPORT_PART} what="The export" props={{}} />
      </DialogContent>
    </Dialog>
  );
}

export default PawnDialog;
