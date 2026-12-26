import type { JSX } from "react";

import type { IDropOverlayProps } from "../../../core/types/props/drop-overlay.props.type.ts";

import { FileDown } from "lucide-react";



/**
 * @description
 * What shows over the whole editor while a file is dragged over the window: a frame around the window, and in its middle
 * a card that says what can be dropped and what dropping it does: project files, a script, a picture, or the folder of the user's game.
 * It takes no pointer: the drop is the window's, wherever it lands.
 *
 * @param props - The drop overlay props
 * @returns The rendered overlay, or nothing while no file is dragged
 */
function DropOverlay(props: IDropOverlayProps): JSX.Element | null {
  if (!props.dragging) {
    return null;
  }

  return (
    <div data-slot="drop-overlay" role="status" className="pointer-events-none fixed inset-0 z-50 bg-veil-deep p-3">
      <div className="flex size-full items-center justify-center rounded-lg border-2 border-dashed border-primary">
        <div className="flex max-w-sm flex-col items-center gap-1 rounded-md border border-edge bg-popover px-5 py-4 text-center shadow-md">
          <FileDown className="mb-1 size-6 text-muted-foreground" />
          <p className="text-sm font-semibold text-balance">Drop project files, a script, a picture or your game folder</p>
          <p className="text-xs text-pretty text-muted-foreground">The first project file, or text of TextDraws, opens and the others join your projects, and the one you are editing stays in this browser. A Pawn script shows what can be imported of it, and a picture goes behind the TextDraws. A game folder is read here, and nothing of it leaves this computer.</p>
        </div>
      </div>
    </div>
  );
}

export default DropOverlay;
