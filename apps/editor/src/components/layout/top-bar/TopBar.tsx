import type { JSX } from "react";

import { Braces, Hand, PanelLeft, PanelRight, Redo2, Settings, Undo2 } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { revealFocused } from "../../../core/utils/reveal.ts";
import MenuButton from "../../command-menu/menu-button/MenuButton.tsx";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import { Separator } from "../../ui/separator.tsx";
import DocumentMenu from "../document-menu/DocumentMenu.tsx";
import EditMenu from "../edit-menu/EditMenu.tsx";
import NewMenu from "../new-menu/NewMenu.tsx";
import ScreenMenu from "../screen-menu/ScreenMenu.tsx";
import ViewMenu from "../view-menu/ViewMenu.tsx";
import ZoomControl from "../zoom-control/ZoomControl.tsx";



/**
 * @description
 * The top bar, along the top of the window. At its start are the editor's logo and name,
 * the document's name with its menu, undo and redo, and the Edit menu. In its middle are the tools, of which the hand is the first,
 * the menu that adds a TextDraw of each kind, and the button that opens the command menu.
 * At its end is what controls the view, the view menu, the target screen and the zoom, the buttons that toggle the panels,
 * and the button that opens the settings.
 * The middle stays in the middle of the window for as long as the two ends leave it room.
 * In a window narrower than 1024 pixels, as one zoomed to twice its size is, the bar keeps to its icons and its numbers:
 * the editor's name, the word of the New menu, the arrows of the menus but the document's, the shape of the target screen
 * and the lines between its groups are left out, so that nothing overlaps. In one narrower than 640 pixels the bar scrolls sideways,
 * and brings what the keyboard goes to into view.
 *
 * @returns The rendered top bar
 */
function TopBar(): JSX.Element {
  return (
    <header data-area="top-bar" onFocus={revealFocused} className="box-content grid h-10 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b bg-panel px-1.5 max-sm:flex max-sm:h-auto max-sm:min-h-10 max-sm:overflow-x-auto max-sm:*:shrink-0 max-sm:scroll-px-2 max-sm:[scrollbar-width:thin]">
      <div className="flex min-w-0 items-center gap-1">
        <div className="flex shrink-0 items-center gap-2 pr-2 pl-1.5">
          <img className="block size-5" src="./favicon.svg" alt="" width="20" height="20" draggable={false} />
          <h1 className="text-sm font-semibold tracking-wide max-lg:sr-only">SATD</h1>
        </div>

        <Separator orientation="vertical" className="mx-1 max-lg:hidden data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />

        <DocumentMenu />

        <Separator orientation="vertical" className="mx-1 max-lg:hidden data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />

        <CommandButton command={ECommand.UNDO}>
          <Undo2 />
        </CommandButton>

        <CommandButton command={ECommand.REDO}>
          <Redo2 />
        </CommandButton>

        <EditMenu />
      </div>

      <div className="flex items-center gap-1">
        <CommandButton command={ECommand.HAND_TOOL} tool>
          <Hand />
        </CommandButton>

        <Separator orientation="vertical" className="mx-1 max-lg:hidden data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />

        <NewMenu />
        <MenuButton />
      </div>

      <div className="flex items-center gap-1 justify-self-end">
        <ViewMenu />
        <ScreenMenu />
        <ZoomControl />

        <Separator orientation="vertical" className="mx-1 max-lg:hidden data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />

        <CommandButton command={ECommand.TOGGLE_LAYERS} align={ESide.RIGHT}>
          <PanelLeft />
        </CommandButton>

        <CommandButton command={ECommand.TOGGLE_SHEET} align={ESide.RIGHT}>
          <Braces />
        </CommandButton>

        <CommandButton command={ECommand.TOGGLE_PROPERTIES} align={ESide.RIGHT}>
          <PanelRight />
        </CommandButton>

        <Separator orientation="vertical" className="mx-1 max-lg:hidden data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />

        <CommandButton command={ECommand.SETTINGS} toggles={false} align={ESide.RIGHT}>
          <Settings />
        </CommandButton>
      </div>
    </header>
  );
}

export default TopBar;
