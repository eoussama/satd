import type { JSX } from "react";

import type { IPanelResizerProps } from "../../../core/types/props/panel-resizer.props.type.ts";

import { PANELS } from "../../../core/consts/panel.const.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { cn } from "../../../core/utils/cn.ts";
import { usePanelResize } from "../../../hooks/panel-resize.hook.ts";
import { usePanelWidth } from "../../../hooks/panel-width.hook.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The edge of a panel toward the stage, which resizes the panel: dragged with the pointer, or moved with the arrow keys.
 * It lies over the panel's border, a few pixels wide so that it is easy to catch, and lights up as a line when it is.
 * Its tooltip stays beside the pointer along the edge, and says what the keys and a double click do, which nothing else shows.
 *
 * @param props - The panel resizer props
 * @returns The rendered edge
 */
function PanelResizer(props: IPanelResizerProps): JSX.Element {
  const { panel } = props;
  const { title, side, widths } = PANELS[panel];
  const width = usePanelWidth(panel);
  const { dragging, handlers } = usePanelResize(panel);

  return (
    <Tooltip trackCursorAxis="y">
      <TooltipTrigger
        render={(
          <div
            role="separator"
            tabIndex={0}
            aria-label={`Resize ${title.toLowerCase()} panel`}
            aria-orientation="vertical"
            aria-valuetext={`${width} pixels`}
            aria-valuenow={width}
            aria-valuemin={widths.min}
            aria-valuemax={widths.max}
            data-dragging={dragging ? "" : undefined}
            className={cn(
              "absolute inset-y-0 z-10 w-2 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:w-0.5 after:transition-colors hover:after:bg-muted-foreground focus-visible:after:bg-ring data-dragging:after:bg-primary",
              side === ESide.LEFT ? "-right-1 after:right-0.5" : "-left-1 after:left-0.5",
            )}
            {...handlers}
          />
        )}
      />

      <TooltipContent side={side === ESide.LEFT ? "right" : "left"} className="h-auto flex-col items-start gap-0.5 py-1">
        <span>Drag to resize, double-click to reset</span>
        <span className="text-muted-foreground">Arrow keys resize it too, and Enter resets</span>
      </TooltipContent>
    </Tooltip>
  );
}

export default PanelResizer;
