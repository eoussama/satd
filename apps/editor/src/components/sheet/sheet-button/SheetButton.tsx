import type { JSX } from "react";

import { Braces } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import CommandKeys from "../../generic/command-keys/CommandKeys.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The button over the stage that shows the document as code, and hides it again: the text and the Pawn code, in the panel beside the canvas.
 * It is called what it says. Where the bar has little room it is an icon, and its tooltip says the rest.
 *
 * @returns The rendered button
 */
function SheetButton(): JSX.Element {
  const { active, run } = useCommand(ECommand.TOGGLE_SHEET);

  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" size="sm" aria-pressed={active === true} data-command={ECommand.TOGGLE_SHEET} className="gap-1.5 px-1.5 font-normal @max-[36rem]/bar:w-6 @max-[36rem]/bar:px-0" onClick={run} />}
      >
        <Braces className="size-3.5" />
        <span className="@max-[36rem]/bar:sr-only">Code</span>
      </TooltipTrigger>

      <TooltipContent>
        Text and Pawn code
        <CommandKeys command={ECommand.TOGGLE_SHEET} />
      </TooltipContent>
    </Tooltip>
  );
}

export default SheetButton;
