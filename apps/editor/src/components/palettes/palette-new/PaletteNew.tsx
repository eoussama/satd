import type { JSX } from "react";

import { Palette, Plus } from "lucide-react";
import { useState } from "react";
import { addEmptyPalette, addFromColors, hasOwnColors } from "../../../core/palette/section.helper.ts";
import { usePaletteListStore } from "../../../state/palette-list.state.ts";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The button that makes a palette, with a menu of the two ways there are: one with nothing in it, and one of the colors the project has already,
 * which is off while the project has none of its own, and says so.
 *
 * @returns The rendered button
 */
function PaletteNew(): JSX.Element {
  // It is asked as the menu opens: nothing changes the project while that is open.
  const [hasColors, setHasColors] = useState(false);

  return (
    <DropdownMenu onOpenChange={isOpen => isOpen && setHasColors(hasOwnColors())}>
      <Tooltip>
        <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="New palette" className="-mr-1" />} />}>
          <Plus />
        </TooltipTrigger>

        <TooltipContent align="end">New palette</TooltipContent>
      </Tooltip>

      {/* The field the new one is named in has the keys. */}
      <DropdownMenuContent align="end" className="min-w-56" finalFocus={() => usePaletteListStore.getState().renaming === null}>
        <DropdownMenuItem onClick={addEmptyPalette}>
          <Plus />
          Empty palette
        </DropdownMenuItem>

        <DropdownMenuItem disabled={!hasColors} onClick={addFromColors}>
          <Palette />
          From this project's colors
          {!hasColors && <span className="ml-auto pl-3 text-xs">No colors of its own yet</span>}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default PaletteNew;
