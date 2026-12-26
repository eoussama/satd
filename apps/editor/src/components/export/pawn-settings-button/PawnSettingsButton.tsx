import type { JSX } from "react";

import { SlidersHorizontal } from "lucide-react";
import { Button } from "../../ui/button.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import PawnSettings from "../pawn-settings/PawnSettings.tsx";



/**
 * @description
 * The button that opens the options the code is written with beside the code, over the canvas: the code changes in view with each of them,
 * which it could not under a dialog.
 *
 * @returns The rendered button and its popover
 */
function PawnSettingsButton(): JSX.Element {
  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger render={<PopoverTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Options of the code" />} />}>
          <SlidersHorizontal />
        </TooltipTrigger>

        <TooltipContent align="start">Options of the code</TooltipContent>
      </Tooltip>

      <PopoverContent side="right" align="start" sideOffset={36} aria-label="Options of the code" className="max-h-(--available-height) w-76 overflow-y-auto px-4 py-2">
        <PawnSettings />
      </PopoverContent>
    </Popover>
  );
}

export default PawnSettingsButton;
