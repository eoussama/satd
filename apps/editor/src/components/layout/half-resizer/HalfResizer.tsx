import type { JSX } from "react";

import { t } from "@satd/language";
import { useHalfResize } from "../../../hooks/half-resize.hook.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The line between the properties and the layers, which shares the side panel between them: dragged with the pointer, or moved with the arrow keys.
 * It lies over the border between the two, a few pixels tall so that it is easy to catch, and lights up as a line when it is, as the edge of a panel does.
 * Where it meets that edge, the edge is caught.
 * Its tooltip stays beside the pointer along the line, and says what the keys and a double click do, which nothing else shows.
 *
 * @returns The rendered line
 */
function HalfResizer(): JSX.Element {
  const { ref, dragging, handlers } = useHalfResize();

  return (
    <div className="relative z-10 h-0">
      <Tooltip trackCursorAxis="x">
        <TooltipTrigger
          render={(
            <div
              ref={ref}
              role="separator"
              tabIndex={0}
              aria-label={t("layout.resizePropertiesAndLayers")}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={100}
              data-dragging={dragging ? "" : undefined}
              className="absolute right-0 left-1 -top-1.25 h-2 cursor-row-resize touch-none outline-none after:pointer-events-none after:absolute after:right-0 after:-left-1 after:top-0.75 after:h-0.5 after:transition-colors hover:after:bg-muted-foreground focus-visible:after:bg-ring data-dragging:after:bg-primary"
              {...handlers}
            />
          )}
        />

        <TooltipContent side="top" className="h-auto flex-col items-start gap-0.5 py-1">
          <span>{t("layout.dragToShareTheHeightDoubleClick")}</span>
          <span className="text-muted-foreground">{t("layout.arrowKeysMoveItTooAndEnter")}</span>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

export default HalfResizer;
