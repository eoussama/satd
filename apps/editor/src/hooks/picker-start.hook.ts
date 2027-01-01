import type { TNullable } from "@eoussama/core";
import type { RefObject } from "react";

import type { ITypedAhead } from "../core/types/ahead.type.ts";

import { useEffect, useLayoutEffect, useRef } from "react";



/**
 * @description
 * How many frames a key that came before the picker waits for there to be something to go to, which is about a second
 */
const PATIENCE = 60;

/**
 * @description
 * Wait for the next frame, by which what a key did shows
 *
 * @returns A promise that settles with it
 */
async function nextFrame(): Promise<void> {
  return new Promise(resolve => void requestAnimationFrame(() => resolve()));
}

/**
 * @description
 * Press the arrow down on what has the focus
 */
function pressDown(): void {
  document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", code: "ArrowDown", bubbles: true, cancelable: true }));
}

/**
 * @description
 * Have a picker go on from what was typed and pressed before it was loaded. The caret is behind what its search opens with, where browsers put it
 * each when they like. An arrow down and Enter that came by then do what they would have done, one after the other, as soon as everything was looked through.
 *
 * @param ref - The search of the picker
 * @param ahead - What was typed before the picker was there, or undefined when nothing could be
 * @param isReady - Whether what was typed has been looked for everywhere
 * @param pickFirst - Picks what was found first
 * @returns Forgets the keys that came before, for when something else is typed meanwhile
 */
export function usePickerStart(ref: RefObject<TNullable<HTMLInputElement>>, ahead: ITypedAhead | undefined, isReady: boolean, pickFirst: () => void): () => void {
  const waitingRef = useRef(ahead);

  useLayoutEffect(() => {
    const field = ref.current;

    field?.setSelectionRange(field.value.length, field.value.length);
  }, [ref]);

  useEffect(() => {
    const waiting = waitingRef.current;
    const field = ref.current;

    if (waiting === undefined || field === null || !isReady) {
      return;
    }

    waitingRef.current = undefined;

    if (waiting.rows === 0) {
      if (waiting.isEntered) {
        pickFirst();
      }

      return;
    }

    void (async () => {
      // What is found can still be on its way to the page.
      for (let frame = 0; frame < PATIENCE && document.activeElement === field; frame++) {
        pressDown();
        await nextFrame();
      }

      for (let row = 1; row < waiting.rows && document.activeElement !== field; row++) {
        pressDown();
        await nextFrame();
      }

      if (waiting.isEntered && field.isConnected && document.activeElement !== field && document.activeElement instanceof HTMLElement) {
        document.activeElement.click();
      }
    })();
  });

  return () => {
    waitingRef.current = undefined;
  };
}
