import type { JSX } from "react";

import { t } from "@satd/language";
import { Play } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import CommandKeys from "../../generic/command-keys/CommandKeys.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The button of the top bar that opens the preview, which has the screen as a player sees it over all of the window.
 * It stands beside the one that exports, and is outlined, since only that one is filled. In a narrow window it is an icon, and its tooltip has the word.
 *
 * @returns The rendered button
 */
function PlayButton(): JSX.Element {
  const { title, available, run } = useCommand(ECommand.PREVIEW);

  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="outline" aria-haspopup="dialog" data-command={ECommand.PREVIEW} data-tour="outcome" disabled={!available} focusableWhenDisabled className="gap-1.5 pe-2.5 ps-2 text-xs max-md:w-7 max-md:px-0" onClick={run} />}
      >
        <Play className="size-3.5" />
        <span className="max-md:sr-only">{title}</span>
      </TooltipTrigger>

      <TooltipContent>
        {t("play.titleAsInTheGame", { title })}
        <CommandKeys command={ECommand.PREVIEW} />
      </TooltipContent>
    </Tooltip>
  );
}

export default PlayButton;
