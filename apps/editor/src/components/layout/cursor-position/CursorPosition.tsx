import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { useLayoutEffect, useRef } from "react";
import { readCursor } from "../../../core/view/cursor.helper.ts";
import { useCursorStore } from "../../../state/cursor.state.ts";
import { useViewStore } from "../../../state/view.state.ts";



/**
 * @description
 * Where the pointer is on the game's screen, in the status bar: in canvas units, which a script places a TextDraw in,
 * and in pixels of the target screen. It follows the pointer and the camera, and is gone while the pointer is off the stage.
 * It renders as the pointer comes over the stage and as it leaves. In between the numbers change with every move,
 * and are written where they show without rendering.
 * Each number has room of its own, so that none moves as another grows, and takes more only when it is longer than any
 * position on the game's screen is. A window too narrow for all of the status bar goes without the pixels first, then without the units.
 *
 * @returns The rendered position, or null while the pointer is not over the stage
 */
function CursorPosition(): TNullable<JSX.Element> {
  const over = useCursorStore(state => state.position !== null);
  const xRef = useRef<HTMLSpanElement>(null);
  const yRef = useRef<HTMLSpanElement>(null);
  const pixelsRef = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    /**
     * @description
     * Write where the pointer is now
     */
    const write = (): void => {
      const { position } = useCursorStore.getState();
      const { camera, screen } = useViewStore.getState();

      if (position === null || xRef.current === null || yRef.current === null || pixelsRef.current === null) {
        return;
      }

      const { units, pixels, decimals } = readCursor(position, camera, screen);

      xRef.current.textContent = units.x.toFixed(decimals);
      yRef.current.textContent = units.y.toFixed(decimals);
      pixelsRef.current.textContent = `${pixels.x}, ${pixels.y} px`;
    };

    const unsubscribes = [useCursorStore.subscribe(write), useViewStore.subscribe(write)];

    write();

    return () => unsubscribes.forEach(unsubscribe => unsubscribe());
  }, [over]);

  if (!over) {
    return null;
  }

  return (
    <>
      <p title="Cursor position, in canvas units" className="flex gap-3 max-md:hidden">
        <span className="min-w-16">
          {"X "}
          <span ref={xRef} className="text-foreground" />
        </span>

        <span className="min-w-16">
          {"Y "}
          <span ref={yRef} className="text-foreground" />
        </span>
      </p>

      <p ref={pixelsRef} title="Cursor position, in pixels of the target screen" className="min-w-28 text-right max-xl:hidden" />
    </>
  );
}

export default CursorPosition;
