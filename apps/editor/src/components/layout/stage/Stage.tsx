import type { JSX } from "react";

import { useCanvas } from "../../../hooks/canvas.hook.ts";
import StageNotice from "../stage-notice/StageNotice.tsx";



/**
 * @description
 * The stage: what is left of the window between the panels, and the infinite canvas the game's screen lies on.
 * It is rendered once, as the element the canvases are put in. What it shows is drawn on them straight from the stores,
 * and the wheel, the pointer and the keys move the view without a component rendering.
 * It takes every gesture of a finger for itself, so that none scrolls or zooms the page.
 * The Tab key reaches it, so that the arrow keys move what is selected without a pointer.
 * Beside it, over its top, stands what the stage has to say once: that it shows the document in outline, and why.
 * That is no part of the canvas, so that a click on it is not a click on the canvas.
 *
 * @returns The rendered stage
 */
function Stage(): JSX.Element {
  const ref = useCanvas<HTMLElement>();

  return (
    <div className="@container relative flex min-w-0 flex-1">
      <main
        ref={ref}
        aria-label="Canvas"
        tabIndex={0}
        className="relative min-w-0 flex-1 touch-none overflow-hidden bg-stage outline-none focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:border focus-visible:after:border-ring"
      />
      <StageNotice />
    </div>
  );
}

export default Stage;
