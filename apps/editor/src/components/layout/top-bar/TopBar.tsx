import type { JSX } from "react";

import { PanelRight, Redo2, Settings, Undo2 } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { revealFocused } from "../../../core/utils/keyboard.ts";
import MenuButton from "../../command-menu/menu-button/MenuButton.tsx";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import PlayButton from "../../play/play-button/PlayButton.tsx";
import { Separator } from "../../ui/separator.tsx";
import EditMenu from "../edit-menu/EditMenu.tsx";
import ExportMenu from "../export-menu/ExportMenu.tsx";
import FileMenu from "../file-menu/FileMenu.tsx";
import TipButton from "../tip-button/TipButton.tsx";
import ViewMenu from "../view-menu/ViewMenu.tsx";



/**
 * @description
 * The top bar, along the top of the window. At its start are the editor's logo and name, the File, Edit and View menus,
 * undo and redo. In its middle is the search, which opens the command menu,
 * and at its end the link to leave a tip, apart from the rest, and the button that shows the side panel, over which it stands, the preview, what exports,
 * and the button that opens the settings.
 * In a window that is the app's own the logo and the name are left out, since the title bar of that window has both: the File menu is first then.
 * The search is in the exact middle of the window, whatever stands at the two ends: they have as much room as each other, and it is never wider than what they leave.
 * In a window narrower than 1024 pixels, as one zoomed to twice its size is, the editor's name, the arrows of the menus and the lines between the groups
 * are left out, and the search gets narrower. In one narrower than 640 pixels the search is an icon, and the bar scrolls sideways
 * and brings what the keyboard goes to into view. In a low window it is lower.
 *
 * @returns The rendered top bar
 */
function TopBar(): JSX.Element {
  return (
    <header data-area="top-bar" onFocus={revealFocused} className="grid h-11 low:h-9 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-b bg-panel px-2 pt-px max-sm:flex max-sm:h-auto max-sm:min-h-11 low:max-sm:min-h-9 max-sm:justify-between max-sm:overflow-x-auto max-sm:*:shrink-0 max-sm:scroll-px-2 max-sm:[scrollbar-width:thin]">
      <div className="flex items-center gap-0.5 *:data-command:text-foreground">
        <div className="flex shrink-0 items-center gap-2 px-1 installed:contents">
          <img className="block size-5 installed:hidden" src="./favicon.svg" alt="" width="20" height="20" draggable={false} />
          <h1 className="text-sm font-semibold tracking-wide max-lg:sr-only installed:sr-only">SATD</h1>
        </div>

        <Separator orientation="vertical" className="mx-1 max-lg:hidden installed:hidden data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />

        <FileMenu />
        <EditMenu />
        <ViewMenu />

        <Separator orientation="vertical" className="mx-1 max-lg:hidden data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />

        <CommandButton command={ECommand.UNDO}>
          <Undo2 />
        </CommandButton>

        <CommandButton command={ECommand.REDO}>
          <Redo2 />
        </CommandButton>
      </div>

      <MenuButton />

      <div className="flex items-center gap-1.5 justify-self-end max-lg:gap-1 *:data-command:text-foreground">
        <TipButton />

        <Separator orientation="vertical" className="max-lg:hidden data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />

        <CommandButton command={ECommand.TOGGLE_SIDE} align={ESide.RIGHT} tour="panel-button">
          <PanelRight className="rtl:-scale-x-100" />
        </CommandButton>

        <PlayButton />
        <ExportMenu />

        <CommandButton command={ECommand.SETTINGS} toggles={false} align={ESide.RIGHT}>
          <Settings />
        </CommandButton>
      </div>
    </header>
  );
}

export default TopBar;
