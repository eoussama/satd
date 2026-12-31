import type { JSX } from "react";

import { findLastFocus } from "../../../core/command-menu/field.helper.ts";
import { PAWN_IMPORT_PART } from "../../../core/consts/part.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.tsx";
import ImportDraft from "../import-draft/ImportDraft.tsx";



/**
 * @description
 * The dialog TextDraws are read from Pawn code in, over the editor. The code stays when the dialog is closed,
 * and is there when it opens again, until it is imported. What is typed or pasted before what it holds is loaded goes on in it. Escape, the button at its corner and a click outside it close it.
 *
 * @returns The rendered dialog, or nothing while it is closed
 */
function ImportDialog(): JSX.Element {
  const open = useDialogStore(state => state.dialog === EDialog.IMPORT_PAWN);

  return (
    <Dialog open={open} onOpenChange={next => !next && useDialogStore.getState().closeDialog()}>
      <DialogContent initialFocus={findFirstFocus} finalFocus={findLastFocus} className="flex h-[46rem] flex-col gap-0 dialog-parts p-0 sm:max-w-[min(68rem,calc(100%-2rem))]">
        <div className="flex min-h-12 shrink-0 flex-col justify-center border-b py-1 pr-12 pl-4">
          <DialogTitle>Import from Pawn</DialogTitle>
          <DialogDescription className="text-xs">The TextDraws a script creates, for SA-MP or open.mp, from its code.</DialogDescription>
        </div>

        <LoadedPart part={PAWN_IMPORT_PART} what="The import" props={{}} standIn={<ImportDraft />} />
      </DialogContent>
    </Dialog>
  );
}

export default ImportDialog;
