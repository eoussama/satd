import type { TNullable } from "@eoussama/core";
import type { RefObject } from "react";

import { useLayoutEffect, useRef } from "react";
import { openStage } from "../core/play/stage.helper.ts";



/**
 * @description
 * What the preview is run in
 */
export interface IPlayRefs {

  /**
   * @description
   * To put on the element whose size is the room there is for the game's screen
   */
  readonly roomRef: RefObject<TNullable<HTMLDivElement>>;

  /**
   * @description
   * To put on the element in it that is as large as the screen shows, and holds a button for each thing that can be selected
   */
  readonly boardRef: RefObject<TNullable<HTMLDivElement>>;

  /**
   * @description
   * To put on the element in that one which the screen is painted in
   */
  readonly hostRef: RefObject<TNullable<HTMLDivElement>>;
}

/**
 * @description
 * Run the preview in some elements for as long as they are in the page: the game's screen as a player sees it, and what they do with it.
 * It starts before the elements are first painted, so the screen never shows empty, and is painted without a render of a component from then on.
 *
 * @returns The refs to put on the elements
 */
export function usePlay(): IPlayRefs {
  const roomRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const [room, board, host] = [roomRef.current, boardRef.current, hostRef.current];

    return room === null || board === null || host === null ? undefined : openStage(room, board, host);
  }, []);

  return { roomRef, boardRef, hostRef };
}
