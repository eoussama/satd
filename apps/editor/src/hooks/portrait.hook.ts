import type { RefObject } from "react";

import { useEffect, useRef, useState } from "react";
import { watchPortrait } from "../core/model/portrait.helper.ts";
import { paintThumbnail } from "../core/sprite/thumbnail.helper.ts";
import { useGameStore } from "../state/game.state.ts";



/**
 * @description
 * What is known of the picture of a model: nothing yet, that it is drawn, or that there is none
 */
type TPortraitState = "waiting" | "drawn" | "none";

/**
 * @description
 * Show the small picture of a model on a canvas, once it was made. It is waited for while what shows it is there:
 * a list that renders only what is in view asks for the pictures of what is looked at.
 * It is asked for again once something else is known of the game: a model that had none may have one
 * when the folder is back within reach.
 *
 * @param model - The number of the model
 * @returns The ref to give the canvas, and whether the picture is waited for, drawn, or not to be had
 */
export function usePortrait(model: number): readonly [ref: RefObject<HTMLCanvasElement | null>, state: TPortraitState] {
  const ref = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<TPortraitState>("waiting");
  const game = useGameStore(store => store.game);

  useEffect(() => {
    return watchPortrait(model, (portrait) => {
      if (portrait !== null && ref.current !== null) {
        paintThumbnail(ref.current, portrait);
      }

      setState(portrait === null ? "none" : "drawn");
    });
  }, [model, game]);

  return [ref, state];
}
