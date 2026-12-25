import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { readCursor } from "../../../core/view/cursor.helper.ts";
import { useCursorStore } from "../../../state/cursor.state.ts";
import { useViewStore } from "../../../state/view.state.ts";



/**
 * @description
 * Where the pointer is on the game's screen, in the status bar: in canvas units, which a script places a TextDraw in,
 * and in pixels of the target screen. It follows the pointer and the camera, and is gone while the pointer is off the stage.
 * Each number has room of its own, so that none moves as another grows, and takes more only when it is longer than any
 * position on the game's screen is. A window too narrow for all of the status bar goes without the pixels first, then without the units.
 *
 * @returns The rendered position, or null while the pointer is not over the stage
 */
function CursorPosition(): TNullable<JSX.Element> {
  const position = useCursorStore(state => state.position);
  const camera = useViewStore(state => state.camera);
  const screen = useViewStore(state => state.screen);

  if (position === null) {
    return null;
  }

  const { units, pixels, decimals } = readCursor(position, camera, screen);

  return (
    <>
      <p title="Cursor position, in canvas units" className="flex gap-3 max-md:hidden">
        <span className="min-w-16">
          {"X "}
          <span className="text-foreground">{units.x.toFixed(decimals)}</span>
        </span>

        <span className="min-w-16">
          {"Y "}
          <span className="text-foreground">{units.y.toFixed(decimals)}</span>
        </span>
      </p>

      <p title="Cursor position, in pixels of the target screen" className="min-w-28 text-right max-lg:hidden">
        {`${pixels.x}, ${pixels.y} px`}
      </p>
    </>
  );
}

export default CursorPosition;
