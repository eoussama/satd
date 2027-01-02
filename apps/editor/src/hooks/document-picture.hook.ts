import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";
import type { RefObject } from "react";

import { useEffect, useRef } from "react";
import { paintPicture, paintScreen } from "../core/prefab/picture.helper.ts";
import { onceNear } from "../core/utils/near.ts";
import { useGameStore } from "../state/game.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";



/**
 * @description
 * Draw a picture of a document on a canvas once that comes near what shows of the page,
 * and draw it again as what is in it, the files of the game or the look of the editor change
 *
 * @param document - What is in it, or null while that is not known, which draws nothing
 * @param paint - Draws it, the same function every time
 * @returns The ref to give the canvas
 */
function useDocumentPicture(document: TNullable<IDocument>, paint: typeof paintPicture): RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement>(null);
  const revision = useGameStore(state => state.revision);
  const look = useSettingsStore(state => state.settings.editor.theme);

  useEffect(() => {
    const canvas = ref.current;
    const controller = new AbortController();

    if (canvas === null || document === null) {
      return;
    }

    const stop = onceNear(canvas, () => void paint(canvas, document, controller.signal));

    return () => {
      controller.abort();
      stop();
    };
  }, [document, paint, revision, look]);

  return ref;
}

/**
 * @description
 * Draw a small picture of a prefab, or of something ready-made, on a canvas
 *
 * @param document - What is in it
 * @returns The ref to give the canvas
 */
export function usePutPicture(document: IDocument): RefObject<HTMLCanvasElement | null> {
  return useDocumentPicture(document, paintPicture);
}

/**
 * @description
 * Draw a small picture of a whole screen on a canvas, which it fills
 *
 * @param document - What is on the screen, or null while that is not known, which draws nothing
 * @returns The ref to give the canvas
 */
export function useScreenPicture(document: TNullable<IDocument>): RefObject<HTMLCanvasElement | null> {
  return useDocumentPicture(document, paintScreen);
}
