import type { IPlayScreenProps } from "../core/types/props/play-screen.props.type.ts";

import { useLayoutEffect, useReducer, useRef } from "react";
import { openStage } from "../core/play/stage.helper.ts";



/**
 * @description
 * Run the preview in some elements for as long as they are in the page: the game's screen as a player sees it, and what they do with it.
 * It starts before the elements are first painted, so the screen never shows empty, and is painted without a render of a component from then on.
 * What it finds as it starts, such as what can be clicked, is rendered before that too by whatever uses this: a component hears of a change
 * of a store only once it was painted, and would say for a moment that there is nothing.
 *
 * @returns The refs to put on the elements
 */
export function usePlay(): IPlayScreenProps {
  const roomRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);

  useLayoutEffect(() => {
    const [room, board, host] = [roomRef.current, boardRef.current, hostRef.current];

    if (room === null || board === null || host === null) {
      return;
    }

    const close = openStage(room, board, host);

    renderAgain();

    return close;
  }, []);

  return { roomRef, boardRef, hostRef };
}
