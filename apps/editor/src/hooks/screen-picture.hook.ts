import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";
import type { RefObject } from "react";

import { useEffect, useRef } from "react";
import { paintScreen } from "../core/prefab/picture.helper.ts";
import { onceNear } from "../core/utils/near.ts";
import { useGameStore } from "../state/game.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";



/**
 * @description
 * Draw a small picture of a whole screen on a canvas once that comes near what shows of the page,
 * and draw it again as what is on the screen, the files of the game or the look of the editor change
 *
 * @param document - What is on the screen, or null while that is not known, which draws nothing
 * @returns The ref to give the canvas
 */
export function useScreenPicture(document: TNullable<IDocument>): RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement>(null);
  const revision = useGameStore(state => state.revision);
  const look = useSettingsStore(state => state.settings.editor.theme);

  useEffect(() => {
    const canvas = ref.current;
    const controller = new AbortController();

    if (canvas === null || document === null) {
      return;
    }

    const stop = onceNear(canvas, () => void paintScreen(canvas, document, controller.signal));

    return () => {
      controller.abort();
      stop();
    };
  }, [document, revision, look]);

  return ref;
}
