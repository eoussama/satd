import type { IDocument } from "@satd/model";
import type { RefObject } from "react";

import { useEffect, useRef } from "react";
import { PREFAB_PICTURE_SIZE } from "../core/consts/prefab.const.ts";
import { THUMBNAIL_MARGIN } from "../core/consts/sprite.const.ts";
import { paintPicture } from "../core/prefab/picture.helper.ts";
import { useGameStore } from "../state/game.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";



/**
 * @description
 * Draw a small picture of a prefab, or of something ready-made, on a canvas once that comes near what shows of the page,
 * and draw it again as what is in it, the files of the game or the look of the editor change
 *
 * @param document - What is in it
 * @returns The ref to give the canvas
 */
export function usePutPicture(document: IDocument): RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement>(null);
  const revision = useGameStore(state => state.revision);
  const look = useSettingsStore(state => state.settings.editor.theme);

  useEffect(() => {
    const canvas = ref.current;
    const controller = new AbortController();

    if (canvas === null) {
      return;
    }

    const paint = (): void => void paintPicture(canvas, document, PREFAB_PICTURE_SIZE, controller.signal);

    if (typeof IntersectionObserver === "undefined") {
      paint();

      return () => controller.abort();
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        paint();
      }
    }, { rootMargin: THUMBNAIL_MARGIN });

    observer.observe(canvas);

    return () => {
      controller.abort();
      observer.disconnect();
    };
  }, [document, revision, look]);

  return ref;
}
