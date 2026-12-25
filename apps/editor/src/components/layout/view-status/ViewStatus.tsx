import type { JSX } from "react";

import { useSyncExternalStore } from "react";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { readOutlineReason } from "../../../core/view/mode.helper.ts";
import { describeView } from "../../../core/view/status.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { subscribeToStores } from "../../../state/stores.helper.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The view in the status bar: whether the stage shows the document as the game draws it or in outline,
 * with which fonts in the first case and why in the second. It is a button that opens the settings on the game's files,
 * which is where the fonts come from and what the game view is missing while it cannot show.
 *
 * @returns The rendered view
 */
function ViewStatus(): JSX.Element {
  const reason = useSyncExternalStore(subscribeToStores, readOutlineReason);
  const game = useGameStore(state => state.game);

  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost" size="sm" className="h-5 px-1.5 font-normal" onClick={() => useDialogStore.getState().openSettings(ESettingsSection.GAME)} />}>
        <span data-slot="view-status">{describeView(reason, game)}</span>
      </TooltipTrigger>

      <TooltipContent side="top" align="end">Game files</TooltipContent>
    </Tooltip>
  );
}

export default ViewStatus;
