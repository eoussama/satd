import type { JSX } from "react";

import { Search } from "lucide-react";

import { ECommand } from "../../../core/enums/command.enum.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { Button } from "../../ui/button.tsx";
import { Kbd } from "../../ui/kbd.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The button of the top bar that opens the command menu, for whoever does not know its shortcut, which it says.
 * It looks like the field it opens, and is called what it shows, so that it can be asked for by voice. In a window with little room it is an icon, and its tooltip says the rest.
 *
 * @returns The rendered button
 */
function MenuButton(): JSX.Element {
  const { title, shortcut, run } = useCommand(ECommand.COMMAND_MENU);

  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <Button
            variant="outline"
            aria-label={`Search: ${title.toLowerCase()}`}
            data-command={ECommand.COMMAND_MENU}
            className="w-40 justify-start gap-2 bg-stage px-2 font-normal text-muted-foreground max-xl:w-7 max-xl:justify-center max-xl:border-transparent max-xl:bg-transparent max-xl:px-0"
            onClick={run}
          />
        )}
      >
        <Search className="size-3.5 max-xl:size-4" />
        <span className="max-xl:hidden">Search</span>
        {shortcut !== null && <Kbd aria-hidden="true" className="ml-auto max-xl:hidden">{shortcut}</Kbd>}
      </TooltipTrigger>
      <TooltipContent>
        {title}
        {shortcut !== null && <Kbd>{shortcut}</Kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

export default MenuButton;
