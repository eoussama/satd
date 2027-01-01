import type { JSX } from "react";

import { t } from "@satd/language";
import { ClipboardPaste, Maximize, Plus, SquareDashedMousePointer } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { returnsFocus } from "../../../core/utils/focus.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import EditItems from "../../generic/edit-items/EditItems.tsx";
import NewItems from "../../generic/new-items/NewItems.tsx";
import { ContextMenuContent } from "../../ui/context-menu.tsx";
import { DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "../../ui/dropdown-menu.tsx";



/**
 * @description
 * The menu of the canvas, which a right click opens. On a TextDraw it is what can be done with what is selected.
 * On nothing it is what can be put there: what the clipboard holds and a new TextDraw of each kind, which go where the menu was opened,
 * with the way to select everything and to see the whole screen. Which of the two it is does not change until it is opened again.
 *
 * @returns The rendered menu
 */
function CanvasMenu(): JSX.Element {
  const empty = useToolStore(state => state.menuOnNothing);

  return (
    <ContextMenuContent aria-label={t("layout.canvasMenu.canvas")} className="min-w-52" finalFocus={returnsFocus}>
      {empty
        ? (
            <>
              <CommandMenuItem command={ECommand.PASTE}>
                <ClipboardPaste />
              </CommandMenuItem>

              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Plus />
                  {t("layout.canvasMenu.new")}
                </DropdownMenuSubTrigger>

                <DropdownMenuSubContent>
                  <NewItems />
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              <DropdownMenuSeparator />

              <CommandMenuItem command={ECommand.SELECT_ALL}>
                <SquareDashedMousePointer />
              </CommandMenuItem>

              <CommandMenuItem command={ECommand.ZOOM_FIT}>
                <Maximize />
              </CommandMenuItem>
            </>
          )
        : <EditItems />}
    </ContextMenuContent>
  );
}

export default CanvasMenu;
