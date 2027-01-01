import type { JSX } from "react";

import { t } from "@satd/language";
import { Search } from "lucide-react";

import { ECommand } from "../../../core/enums/command.enum.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { Button } from "../../ui/button.tsx";
import { Kbd } from "../../ui/kbd.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The button in the middle of the top bar that opens the command menu, for whoever does not know its shortcut, which it says.
 * It looks like the field it opens, and is called what it shows, so that it can be asked for by voice. It gets narrower with the window,
 * and in one with little room it is an icon, whose tooltip says the rest.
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
            aria-haspopup="dialog"
            data-command={ECommand.COMMAND_MENU}
            data-tour="search"
            className="w-85 max-xl:w-72 max-[70rem]:w-60 justify-start gap-2 bg-stage px-2 text-xs font-normal text-muted-foreground max-[50rem]:w-52 max-md:w-40 max-[45rem]:w-24 max-sm:w-7 max-sm:justify-center max-sm:border-transparent max-sm:bg-transparent max-sm:px-0"
            onClick={run}
          />
        )}
      >
        <Search className="size-3.5 max-sm:size-4" />

        <span className="max-sm:sr-only">
          {t("commandMenu.menuButton.search")}
          <span className="max-md:sr-only">
            {" "}
            {t("commandMenu.orDoAnything")}
          </span>
        </span>

        {shortcut !== null && <Kbd aria-hidden="true" className="ml-auto max-[45rem]:hidden">{shortcut}</Kbd>}
      </TooltipTrigger>
      <TooltipContent>
        {title}
        {shortcut !== null && <Kbd>{shortcut}</Kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

export default MenuButton;
