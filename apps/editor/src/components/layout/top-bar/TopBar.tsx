import type { JSX } from "react";

import { PanelLeft, PanelRight, Redo2, Undo2 } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import { Separator } from "../../ui/separator.tsx";
import DocumentMenu from "../document-menu/DocumentMenu.tsx";



/**
 * @description
 * The top bar, along the top of the window. At its start are the editor's logo and name,
 * the document's name with its menu, and undo and redo. At its end are the buttons that toggle the panels.
 * What stands between them is free for the tools, and the end for what controls the view.
 *
 * @returns The rendered top bar
 */
function TopBar(): JSX.Element {
  return (
    <header className="box-content flex h-10 shrink-0 items-center justify-between gap-2 border-b bg-panel px-1.5">
      <div className="flex min-w-0 items-center gap-1">
        <div className="flex items-center gap-2 pr-2 pl-1.5">
          <img className="block size-5" src="./favicon.svg" alt="" width="20" height="20" draggable={false} />
          <h1 className="text-sm font-semibold tracking-wide">SATD</h1>
        </div>

        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />

        <DocumentMenu />

        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />

        <CommandButton command={ECommand.UNDO}>
          <Undo2 />
        </CommandButton>

        <CommandButton command={ECommand.REDO}>
          <Redo2 />
        </CommandButton>
      </div>

      <div className="flex items-center gap-1">
        <CommandButton command={ECommand.TOGGLE_LAYERS} align={ESide.RIGHT}>
          <PanelLeft />
        </CommandButton>

        <CommandButton command={ECommand.TOGGLE_PROPERTIES} align={ESide.RIGHT}>
          <PanelRight />
        </CommandButton>
      </div>
    </header>
  );
}

export default TopBar;
