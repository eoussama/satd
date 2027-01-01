import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { t } from "@satd/language";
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
 * Each names what it counts in, and stands as far from the other as everything else at that end of the bar, so that they read as two:
 * on a screen of 640 by 480 the numbers are nearly the same.
 * Each takes the room its numbers need and no more, so that the two of it stay together.
 * A window too narrow for all of the status bar goes without the pixels first, then without the units.
 *
 * @returns The rendered position, or null while the pointer is not over the stage
 */
function CursorPosition(): TNullable<JSX.Element> {
  const over = useCursorStore(state => state.position !== null);
  const xRef = useRef<HTMLSpanElement>(null);
  const yRef = useRef<HTMLSpanElement>(null);
  const pixelXRef = useRef<HTMLSpanElement>(null);
  const pixelYRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    /**
     * @description
     * Write where the pointer is now
     */
    const write = (): void => {
      const { position } = useCursorStore.getState();
      const { camera, screen } = useViewStore.getState();

      if (position === null || xRef.current === null || yRef.current === null || pixelXRef.current === null || pixelYRef.current === null) {
        return;
      }

      const { units, pixels, decimals } = readCursor(position, camera, screen);

      xRef.current.textContent = units.x.toFixed(decimals);
      yRef.current.textContent = units.y.toFixed(decimals);
      pixelXRef.current.textContent = String(pixels.x);
      pixelYRef.current.textContent = String(pixels.y);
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
      <span dir="ltr" title={t("layout.cursorPositionInCanvasUnits")} className="flex gap-2 max-md:hidden">
        <span>
          {"X "}
          <span ref={xRef} className="text-foreground" />
        </span>

        <span>
          {"Y "}
          <span ref={yRef} className="text-foreground" />
        </span>

        <span>{` ${t("layout.cursorPosition.units")}`}</span>
      </span>

      <span dir="ltr" title={t("layout.cursorPositionInPixelsOfTheTarget")} className="flex gap-2 max-xl:hidden">
        <span>
          {"X "}
          <span ref={pixelXRef} className="text-foreground" />
        </span>

        <span>
          {"Y "}
          <span ref={pixelYRef} className="text-foreground" />
        </span>

        <span>{" px"}</span>
      </span>
    </>
  );
}

export default CursorPosition;
