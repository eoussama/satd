import type { TNullable } from "@eoussama/core";
import type { RefObject } from "react";

import type { ITypedAhead } from "../core/types/ahead.type.ts";

import { useEffect, useLayoutEffect, useRef } from "react";



/**
 * @description
 * Have a picker go on from what was typed before it was loaded: the caret is behind what its search opens with, where browsers put it each when they like,
 * and Enter that came by then picks as soon as there is something to pick from
 *
 * @param ref - The search of the picker
 * @param ahead - What was typed before the picker was there, or undefined when nothing could be
 * @param isReady - Whether what was typed has been looked for everywhere
 * @param pickFirst - Picks what was found first
 * @returns Forgets that Enter came, for when something else is typed meanwhile
 */
export function usePickerStart(ref: RefObject<TNullable<HTMLInputElement>>, ahead: ITypedAhead | undefined, isReady: boolean, pickFirst: () => void): () => void {
  const enteredRef = useRef(ahead?.isEntered === true);

  useLayoutEffect(() => {
    const field = ref.current;

    field?.setSelectionRange(field.value.length, field.value.length);
  }, [ref]);

  useEffect(() => {
    if (enteredRef.current && isReady) {
      enteredRef.current = false;
      pickFirst();
    }
  });

  return () => {
    enteredRef.current = false;
  };
}
