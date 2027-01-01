import type { JSX } from "react";

import { t } from "@satd/language";
import { ChevronDown, Search, SquareDashed, SquareDashedMousePointer } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { returnsFocus } from "../../../core/utils/focus.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import EditItems from "../../generic/edit-items/EditItems.tsx";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuSeparator, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The Edit menu of the top bar: what can be done with the selected TextDraws, which is what the menus of the canvas and of the list of layers have,
 * with what selects everything, nothing or what is looked for between what the clipboard does and what changes them.
 *
 * @returns The rendered button and its menu
 */
function EditMenu(): JSX.Element {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost" className="gap-1 px-2 text-foreground" />} />}>
          {t("layout.editMenu.edit")}
          <ChevronDown className="size-3.5 text-muted-foreground max-lg:hidden" />
        </TooltipTrigger>

        <TooltipContent>{t("layout.editMenu.editMenu")}</TooltipContent>
      </Tooltip>

      <DropdownMenuContent className="min-w-52" finalFocus={returnsFocus}>
        <EditItems>
          <CommandMenuItem command={ECommand.SELECT_ALL}>
            <SquareDashedMousePointer />
          </CommandMenuItem>

          <CommandMenuItem command={ECommand.DESELECT}>
            <SquareDashed />
          </CommandMenuItem>

          <CommandMenuItem command={ECommand.FIND_LAYER}>
            <Search />
          </CommandMenuItem>

          <DropdownMenuSeparator />
        </EditItems>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default EditMenu;
