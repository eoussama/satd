import type { JSX } from "react";

import { ChevronDown, Plus } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The New menu of the top bar, which adds a TextDraw of each kind to the document: text, a box, a sprite and a model preview.
 * Each is put in the middle of what the camera shows and selected, as one step.
 * In a narrow window the button keeps its plus and leaves its word out, which its name and its tooltip still say.
 *
 * @returns The rendered button and its menu
 */
function NewMenu(): JSX.Element {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={(
            <DropdownMenuTrigger
              render={<Button variant="ghost" className="gap-1 pr-1.5 pl-2 text-foreground" />}
            />
          )}
        >
          <Plus className="text-muted-foreground" />
          <span className="max-lg:sr-only">New</span>
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </TooltipTrigger>

        <TooltipContent>New TextDraw</TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="center">
        <CommandMenuItem command={ECommand.NEW_TEXTDRAW} label="Text">
          <KindIcon kind={ETextDrawKind.TEXT} />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.NEW_BOX} label="Box">
          <KindIcon kind={ETextDrawKind.BOX} />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.NEW_SPRITE} label="Sprite">
          <KindIcon kind={ETextDrawKind.SPRITE} />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.NEW_PREVIEW} label="Model preview">
          <KindIcon kind={ETextDrawKind.PREVIEW} />
        </CommandMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default NewMenu;
