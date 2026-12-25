import type { JSX } from "react";

import type { IDropOverlayProps } from "../../../core/types/props/drop-overlay.props.type.ts";

import { FileDown } from "lucide-react";



/**
 * @description
 * What shows over the whole editor while a file is dragged over the window: a frame that says the file can be dropped,
 * and what dropping it does. It takes no pointer: the drop is the window's, wherever it lands.
 *
 * @param props - The drop overlay props
 * @returns The rendered overlay, or nothing while no file is dragged
 */
function DropOverlay(props: IDropOverlayProps): JSX.Element | null {
  if (!props.dragging) {
    return null;
  }

  return (
    <div data-slot="drop-overlay" role="status" className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-stage/70 p-3">
      <div className="flex size-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-primary">
        <FileDown className="size-6 text-primary" />
        <p className="text-sm font-semibold">Drop a project file to open it</p>
        <p className="text-xs text-muted-foreground">It opens as a project of its own. The one you are editing stays in this browser.</p>
      </div>
    </div>
  );
}

export default DropOverlay;
