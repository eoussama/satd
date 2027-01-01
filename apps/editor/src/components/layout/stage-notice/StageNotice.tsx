import type { JSX } from "react";

import { t } from "@satd/language";
import { X } from "lucide-react";
import { useSyncExternalStore } from "react";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { EOutlineReason } from "../../../core/enums/outline-reason.enum.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { readOutlineReason } from "../../../core/view/mode.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useNoticeStore } from "../../../state/notice.state.ts";
import { subscribeToStores } from "../../../state/stores.helper.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * What the stage says of each reason it is in outline that lasts and that the user did not choose
 */
const TEXTS = {
  [EOutlineReason.NO_GAME]: t("layout.thisIsTheOutlineViewSatdShips"),
  [EOutlineReason.NO_WEBGL]: t("layout.thisIsTheOutlineViewThisBrowser"),
} as const;

/**
 * @description
 * The same in the few words a low window has the room for, after the name of the view
 */
const SHORT_TEXTS = {
  [EOutlineReason.NO_GAME]: t("layout.theGameViewNeedsYourGameFiles"),
  [EOutlineReason.NO_WEBGL]: t("layout.theGameViewNeedsWebgl2"),
} as const;

/**
 * @description
 * What the stage says, once, when it shows the document in outline and the user did not choose that:
 * why, and for want of the game's files the way to hand them over. It lies over the top of the stage, under the ruler,
 * since the toasts come up at the bottom. On a stage too narrow for one row the button goes under the words.
 * In a low window, where that would hide half the stage, it is one line of few words, and the one word the status bar has for it on a stage too narrow for them.
 * Sent away, it does not come back, on this visit or the next: the status bar goes on saying which view shows.
 * It says nothing when the user chose the outline view, nothing in the game view, nothing while the graphics card
 * paints nothing for a moment, which the status bar says, and nothing behind the setup, which lets the stage be seen and has enough to say by itself.
 *
 * @returns The rendered notice, or nothing when there is nothing to say or it was said
 */
function StageNotice(): JSX.Element | null {
  const reason = useSyncExternalStore(subscribeToStores, readOutlineReason);
  const dismissed = useNoticeStore(state => state.dismissed);
  const isSetUp = useDialogStore(state => state.dialog === EDialog.SETUP);

  if (isSetUp || reason === null || reason === EOutlineReason.CHOSEN || reason === EOutlineReason.NOT_PAINTED || dismissed.has(reason)) {
    return null;
  }

  return (
    <div data-slot="stage-notice" role="note" aria-label={t("layout.stageNotice.outlineView")} className="pointer-events-auto grid w-max max-w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-edge bg-popover py-1.5 pr-1.5 pl-3 text-xs shadow-md @md:grid-cols-[minmax(0,1fr)_auto_auto] low:flex low:gap-1 low:py-0.5 low:pr-0.5 low:pl-2">
      <p className="max-w-104 text-pretty low:hidden">{TEXTS[reason]}</p>

      <p className="hidden min-w-0 truncate low:block">
        {t("layout.stageNotice.outlineView")}
        <span className="sr-only @md:not-sr-only">{`. ${SHORT_TEXTS[reason]}`}</span>
      </p>

      {reason === EOutlineReason.NO_GAME && (
        <Button size="sm" className="row-start-2 justify-self-start @md:row-start-auto" onClick={() => useDialogStore.getState().openSettings(ESettingsSection.GAME)}>{t("layout.stageNotice.gameFiles")}</Button>
      )}

      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("layout.stageNotice.dismiss")} className="col-start-2 row-start-1 self-start low:self-center @md:col-start-auto @md:row-start-auto @md:self-center" onClick={() => useNoticeStore.getState().dismiss(reason)} />}>
          <X className="size-3.5" />
        </TooltipTrigger>

        <TooltipContent side="top">{t("layout.stageNotice.dismiss")}</TooltipContent>
      </Tooltip>
    </div>
  );
}

export default StageNotice;
