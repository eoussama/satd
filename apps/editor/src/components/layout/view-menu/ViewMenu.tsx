import type { JSX } from "react";

import { ChevronDown, Grid3x3 } from "lucide-react";
import { GRID_SIZES } from "../../../core/consts/view.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useViewStore } from "../../../state/view.state.ts";
import CommandMenuCheckboxItem from "../../generic/command-menu-checkbox-item/CommandMenuCheckboxItem.tsx";
import { Button } from "../../ui/button.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The view menu of the top bar: what is shown over the canvas beside the document, and whether things snap.
 * The grid, the rulers and snapping are each toggled by their command, and the size of the grid is picked from the ones offered.
 *
 * @returns The rendered button and its menu
 */
function ViewMenu(): JSX.Element {
  const gridSize = useViewStore(state => state.options.gridSize);
  const setGridSize = useViewStore(state => state.setGridSize);

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost" className="gap-1 px-2" />} />}>
          View
          <ChevronDown className="size-3.5" />
        </TooltipTrigger>

        <TooltipContent>View menu</TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="end">
        <CommandMenuCheckboxItem command={ECommand.TOGGLE_GRID} />
        <CommandMenuCheckboxItem command={ECommand.TOGGLE_RULERS} />
        <CommandMenuCheckboxItem command={ECommand.TOGGLE_SNAPPING} />

        <DropdownMenuSeparator />

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Grid3x3 />
            Grid size
          </DropdownMenuSubTrigger>

          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={gridSize} onValueChange={setGridSize}>
              {GRID_SIZES.map(size => (
                <DropdownMenuRadioItem key={size} value={size} closeOnClick>
                  {size === 1 ? "1 unit" : `${size} units`}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default ViewMenu;
