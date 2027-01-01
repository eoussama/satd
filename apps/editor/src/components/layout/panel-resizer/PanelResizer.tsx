import type { JSX } from "react";

import type { IPanelResizerProps } from "../../../core/types/props/panel-resizer.props.type.ts";

import { t } from "@satd/language";
import { PANELS } from "../../../core/consts/panel.const.ts";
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
  const { resize, widths } = PANELS[panel];
  const width = usePanelWidth(panel);
  const { dragging, handlers } = usePanelResize(panel);

  return (
    <Tooltip trackCursorAxis="y">
      <TooltipTrigger
        render={(
          <div
            role="separator"
            tabIndex={0}
            aria-label={resize}
            aria-orientation="vertical"
            aria-valuetext={t("common.pixels", { count: width })}
            aria-valuenow={width}
            aria-valuemin={widths.min}
            aria-valuemax={widths.max}
            data-dragging={dragging ? "" : undefined}
            className="absolute inset-y-0 -start-1 z-10 w-2 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:start-0.5 after:w-0.5 after:transition-colors hover:after:bg-muted-foreground focus-visible:after:bg-ring data-dragging:after:bg-primary"
            {...handlers}
          />
        )}
      />

      <TooltipContent side="inline-start" className="h-auto flex-col items-start gap-0.5 py-1">
        <span>{t("layout.dragToResizeDoubleClickToReset")}</span>
        <span className="text-muted-foreground">{t("layout.arrowKeysResizeItTooAndEnter")}</span>
      </TooltipContent>
    </Tooltip>
  );
}

export default PanelResizer;
