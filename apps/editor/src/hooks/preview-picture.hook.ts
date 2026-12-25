import type { RefObject } from "react";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { PREVIEWS } from "../core/preview/previews.helper.ts";
import { useGameStore } from "../state/game.state.ts";



/**
 * @description
 * Show the picture of a model preview of the document on a canvas, and keep it the one the preview has.
 * Each picture is drawn as it arrives, with nothing rendered: while a model is turned one comes with every frame or two.
 * A canvas that has no picture to show keeps the one it had, for whoever uses it to cover.
 *
 * @param id - The id of the TextDraw
 * @returns The ref to give the canvas, and whether the preview has a picture now
 */
export function usePreviewPicture(id: string): readonly [ref: RefObject<HTMLCanvasElement | null>, shown: boolean] {
  const ref = useRef<HTMLCanvasElement>(null);
  const shown = useSyncExternalStore(useGameStore.subscribe, () => PREVIEWS.has(id));

  useEffect(() => {
    let drawn: unknown = null;

    /**
     * @description
     * Draw the picture the preview has now, unless the canvas shows it already
     */
    const draw = (): void => {
      const canvas = ref.current;
      const picture = PREVIEWS.get(id);

      if (canvas === null || picture === undefined || picture === drawn) {
        return;
      }

      const { width, height, pixels } = picture;

      drawn = picture;
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), 0, 0);
    };

    draw();

    return useGameStore.subscribe(draw);
  }, [id, shown]);

  return [ref, shown];
}
