import type { JSX } from "react";

import { ChevronDown, Plus } from "lucide-react";
import NewItems from "../../generic/new-items/NewItems.tsx";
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
          <ChevronDown className="size-3.5 text-muted-foreground max-lg:hidden" />
        </TooltipTrigger>

        <TooltipContent>New TextDraw</TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="center">
        <NewItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default NewMenu;
