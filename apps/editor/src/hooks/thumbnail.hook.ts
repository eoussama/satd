import type { RefObject } from "react";

import { useEffect, useRef, useState } from "react";
import { THUMBNAIL_MARGIN } from "../core/consts/sprite.const.ts";
import { readThumbnail } from "../core/game/libraries.helper.ts";
import { paintThumbnail } from "../core/sprite/thumbnail.helper.ts";



/**
 * @description
 * Show the small picture of a texture of a sprite library on a canvas, once the canvas comes near what shows of the list
 * it is in: a list of hundreds of textures asks for the pictures of the few that are looked at.
 * In a browser that cannot tell when that is, the picture is asked for at once.
 *
 * @param library - The library of the texture
 * @param texture - The texture
 * @returns The ref to give the canvas, and whether the game turned out to have no picture for the texture
 */
export function useThumbnail(library: string, texture: string): readonly [ref: RefObject<HTMLCanvasElement | null>, missing: boolean] {
  const ref = useRef<HTMLCanvasElement>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    let stopped = false;

    if (canvas === null) {
      return;
    }

    /**
     * @description
     * Ask for the picture and draw it, unless the canvas is gone or shows another texture by then
     *
     * @returns A promise that settles once the picture is drawn, or is known not to be
     */
    const load = async (): Promise<void> => {
      const thumbnail = await readThumbnail(library, texture);

      if (stopped) {
        return;
      }

      setMissing(thumbnail === null);

      if (thumbnail !== null) {
        paintThumbnail(canvas, thumbnail);
      }
    };

    if (typeof IntersectionObserver === "undefined") {
      void load();

      return () => {
        stopped = true;
      };
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        void load();
      }
    }, { rootMargin: THUMBNAIL_MARGIN });

    observer.observe(canvas);

    return () => {
      stopped = true;
      observer.disconnect();
    };
  }, [library, texture]);

  return [ref, missing];
}
