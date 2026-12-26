import type { JSX } from "react";

import { ChevronDown, Plus } from "lucide-react";
import { KINDS } from "../../../core/consts/kind.const.ts";
import { cn } from "../../../core/utils/cn.ts";
import { findCanvas } from "../../../core/utils/focus.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import NewItems from "../../generic/new-items/NewItems.tsx";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The New menu of the top bar, which begins a TextDraw of each kind: text, a box, a sprite and a model preview.
 * What is picked in it is the tool that draws one on the canvas, which gets the keys. The button is filled with the accent for as long as it is taken up,
 * as the button of any tool is, and has the icon of what it draws in place of its plus.
 * In a narrow window the button keeps its plus and leaves its word out, which its name and its tooltip still say.
 *
 * @returns The rendered button and its menu
 */
function NewMenu(): JSX.Element {
  const tool = useToolStore(state => state.tool);

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={(
            <DropdownMenuTrigger
              render={<Button variant={tool === null ? "ghost" : "default"} className={cn("gap-1 pr-1.5 pl-2", tool === null && "text-foreground")} />}
            />
          )}
        >
          {tool === null ? <Plus className="text-muted-foreground" /> : <KindIcon kind={tool} className="text-current" />}
          <span className="max-lg:sr-only">New</span>
          <ChevronDown className={cn("size-3.5 max-lg:hidden", tool === null && "text-muted-foreground")} />
        </TooltipTrigger>

        <TooltipContent>{tool === null ? "New TextDraw" : `Drawing a ${KINDS[tool].title.toLowerCase()}`}</TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="center" finalFocus={() => useToolStore.getState().tool === null || findCanvas()}>
        <NewItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default NewMenu;
