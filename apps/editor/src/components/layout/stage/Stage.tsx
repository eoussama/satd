import type { JSX } from "react";

import { useCanvas } from "../../../hooks/canvas.hook.ts";



/**
 * @description
 * The stage: what is left of the window between the panels, and the infinite canvas the game's screen lies on.
 * It is rendered once, as the element the canvases are put in. What it shows is drawn on them straight from the stores,
 * and the wheel, the pointer and the keys move the view without a component rendering.
 * It takes every gesture of a finger for itself, so that none scrolls or zooms the page.
 *
 * @returns The rendered stage
 */
function Stage(): JSX.Element {
  const ref = useCanvas<HTMLElement>();

  return <main ref={ref} className="relative min-w-0 flex-1 touch-none overflow-hidden bg-stage" />;
}

export default Stage;
