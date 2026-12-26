import type { JSX } from "react";

import { SlidersHorizontal } from "lucide-react";
import { useRef } from "react";
import { PAWN_SETTINGS_PART } from "../../../core/consts/part.const.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Button } from "../../ui/button.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The button that opens the options the code is written with beside the panel it stands in, over the canvas: all of the code stays in view
 * and changes with each of them, which it could not under a dialog.
 *
 * @returns The rendered button and its popover
 */
function PawnSettingsButton(): JSX.Element {
  const ref = useRef<HTMLButtonElement>(null);

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger render={<PopoverTrigger render={<Button ref={ref} variant="ghost" size="icon-sm" aria-label="Options of the code" />} />}>
          <SlidersHorizontal />
        </TooltipTrigger>

        <TooltipContent align="start">Options of the code</TooltipContent>
      </Tooltip>

      <PopoverContent
        anchor={() => ref.current?.closest("aside") ?? ref.current}
        side="right"
        align="start"
        sideOffset={8}
        alignOffset={8}
        aria-label="Options of the code"
        className="max-h-(--available-height) w-76 overflow-y-auto px-4 py-2"
      >
        <LoadedPart part={PAWN_SETTINGS_PART} what="The options" props={{}} />
      </PopoverContent>
    </Popover>
  );
}

export default PawnSettingsButton;
