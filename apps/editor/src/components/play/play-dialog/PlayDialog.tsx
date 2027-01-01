import type { JSX } from "react";

import { t } from "@satd/language";
import { findLastFocus } from "../../../core/command-menu/field.helper.ts";
import { PLAY_PART } from "../../../core/consts/part.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.tsx";



/**
 * @description
 * The preview: the game's screen as a player sees it, over all of the window, with nothing of the editor on it.
 * It lies over the editor and changes nothing of it, so that closing it leads back to just what was there, with the focus where it was.
 * It is dark whatever the look of the editor is, as what surrounds a game is.
 * Escape and its own button close it. What it holds is a part of the editor of its own.
 *
 * @returns The rendered preview, or nothing while it is closed
 */
function PlayDialog(): JSX.Element {
  const open = useDialogStore(state => state.preview);

  return (
    <Dialog open={open} onOpenChange={next => !next && useDialogStore.getState().closePreview()}>
      <DialogContent
        data-ground="dark"
        initialFocus={findFirstFocus}
        finalFocus={findLastFocus}
        showCloseButton={false}
        overlayClassName="hidden"
        className="top-0 left-0 flex h-full max-h-none w-full max-w-none translate-none flex-col gap-0 overflow-hidden rounded-none border-0 bg-surround p-0 text-foreground shadow-none in-data-command-menu-open:opacity-100 sm:max-w-none"
      >
        <DialogTitle className="sr-only">{t("play.playDialog.preview")}</DialogTitle>
        <DialogDescription className="sr-only">{t("play.theGamesScreenAsAPlayerSees")}</DialogDescription>

        <LoadedPart part={PLAY_PART} what={t("play.playDialog.thePreview")} props={{}} />
      </DialogContent>
    </Dialog>
  );
}

export default PlayDialog;
