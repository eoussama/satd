import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { t } from "@satd/language";
import { ArrowLeft, ArrowLeftToLine, ArrowRight, ArrowRightToLine, GalleryHorizontal } from "lucide-react";
import { formatCommandShortcut } from "../../../core/commands/keymap.helper.ts";
import { PLACE_COMMANDS } from "../../../core/consts/tab.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { goToTab } from "../../../core/tabs/going.helper.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { useKeymap } from "../../../hooks/keymap.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import { DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "../../ui/dropdown-menu.tsx";



/**
 * @description
 * The part of the view menu that goes from one open project to another: each of them, in the order of the tabs and with the shortcut of its place,
 * and under them what goes to the one beside, and what puts the tab that is on elsewhere. It is only there while several projects are open,
 * as the strip of tabs is, whose tabs a narrow window does not show all of.
 *
 * @returns The rendered item and the menu it opens, or null while one project is open
 */
function ProjectsMenu(): TNullable<JSX.Element> {
  const tabs = useTabsStore(state => state.tabs);
  const on = useProjectStore(state => state.id);
  const name = useSettledDocument(state => state.history.present.state.name);
  const keymap = useKeymap();

  if (tabs.length < 2) {
    return null;
  }

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <GalleryHorizontal />
        {t("tabs.projectsMenu.openProjects")}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="max-w-80">
        <DropdownMenuRadioGroup value={on}>
          {tabs.map((tab, index) => {
            const command = PLACE_COMMANDS[index];
            const shortcut = command === undefined ? null : formatCommandShortcut(keymap, command, getPlatform());

            return (
              <DropdownMenuRadioItem key={tab.id} value={tab.id} closeOnClick onClick={() => void goToTab(tab.id)}>
                <span className="truncate">{tab.id === on ? name : tab.name}</span>
                {shortcut !== null && <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut>}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <CommandMenuItem command={ECommand.NEXT_PROJECT}>
          <ArrowRight className="rtl:-scale-x-100" />
        </CommandMenuItem>
        <CommandMenuItem command={ECommand.PREVIOUS_PROJECT}>
          <ArrowLeft className="rtl:-scale-x-100" />
        </CommandMenuItem>
        <DropdownMenuSeparator />
        <CommandMenuItem command={ECommand.MOVE_TAB_LEFT}>
          <ArrowLeftToLine className="rtl:-scale-x-100" />
        </CommandMenuItem>
        <CommandMenuItem command={ECommand.MOVE_TAB_RIGHT}>
          <ArrowRightToLine className="rtl:-scale-x-100" />
        </CommandMenuItem>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

export default ProjectsMenu;
