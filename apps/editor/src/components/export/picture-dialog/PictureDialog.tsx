import type { JSX } from "react";

import { t } from "@satd/language";
import { findLastFocus } from "../../../core/command-menu/field.helper.ts";
import { PICTURE_EXPORT_PART } from "../../../core/consts/part.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.tsx";
import PictureGate from "../picture-gate/PictureGate.tsx";



/**
 * @description
 * The dialog the game's screen is exported as a picture in, over the editor. Nothing is painted behind a closed dialog.
 * While the editor knows no files of the user's game it says that there is nothing true to paint, and points at them.
 * Escape, the button at its corner and a click outside it close it.
 *
 * @returns The rendered dialog, or nothing while it is closed
 */
function PictureDialog(): JSX.Element {
  const open = useDialogStore(state => state.dialog === EDialog.EXPORT_PICTURE);
  const hasGame = useGameStore(state => state.game !== null);

  return (
    <Dialog open={open} onOpenChange={next => !next && useDialogStore.getState().closeDialog()}>
      <DialogContent initialFocus={findFirstFocus} finalFocus={findLastFocus} className="flex h-[38rem] flex-col gap-0 dialog-parts p-0 sm:max-w-[min(68rem,calc(100%-2rem))]">
        <div className="flex min-h-12 shrink-0 flex-col justify-center border-b py-1 pe-12 ps-4">
          <DialogTitle>{t("export.exportAsAPicture")}</DialogTitle>
          <DialogDescription className="text-xs">{t("export.theGamesScreenAsAPlayerSees")}</DialogDescription>
        </div>

        {hasGame ? <LoadedPart part={PICTURE_EXPORT_PART} what={t("export.pictureDialog.theExport")} props={{}} /> : <PictureGate />}
      </DialogContent>
    </Dialog>
  );
}

export default PictureDialog;
