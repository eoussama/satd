import type { JSX } from "react";

import type { TOutlineReason } from "../../../core/enums/outline-reason.enum.ts";

import { t } from "@satd/language";
import { EOutlineReason } from "../../../core/enums/outline-reason.enum.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { getOutlineReason } from "../../../core/view/mode.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { usePlayStore } from "../../../state/play.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { Button } from "../../ui/button.tsx";



/**
 * @description
 * What is said of each reason the preview is in outline. That the user chose the outline view for the canvas is none here.
 */
const TEXTS: Readonly<Partial<Record<TOutlineReason, string>>> = {
  [EOutlineReason.NO_GAME]: t("play.withYourGameFilesItIsDrawn"),
  [EOutlineReason.NO_WEBGL]: t("play.thisBrowserGivesNoWebgl2WhichIt"),
  [EOutlineReason.NOT_PAINTED]: t("play.theGraphicsCardPaintsNothingNow"),
};

/**
 * @description
 * One line over the screen of the preview that says why it is in outline, and for want of the game's files the way to pick them.
 * The settings open over the preview, which goes on once they are closed.
 *
 * @returns The rendered line, or nothing while the screen shows as in the game
 */
function PlayNotice(): JSX.Element | null {
  const options = useViewStore(state => state.options);
  const webgl = useViewStore(state => state.webgl);
  const hasGame = useGameStore(state => state.game !== null);
  const isPainting = usePlayStore(state => state.isPainting);
  const reason = getOutlineReason({ ...options, outline: false }, hasGame, webgl) ?? (isPainting ? null : EOutlineReason.NOT_PAINTED);

  if (reason === null) {
    return null;
  }

  return (
    <p role="note" className="flex shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 pb-2 text-center text-xs text-muted-foreground">
      <span>
        <span className="text-warning">{t("play.shownInOutline")}</span>
        {` ${TEXTS[reason]}`}
      </span>

      {reason === EOutlineReason.NO_GAME && (
        <Button variant="outline" size="sm" className="text-foreground" onClick={() => useDialogStore.getState().openSettings(ESettingsSection.GAME)}>{t("play.playNotice.gameFiles")}</Button>
      )}
    </p>
  );
}

export default PlayNotice;
