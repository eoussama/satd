import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { RefObject } from "react";

import type { TWordColor } from "../core/enums/word-color.enum.ts";
import type { IWordColors } from "../core/types/words.type.ts";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { giveWordColor, readWordColors } from "../core/words/color.helper.ts";
import { goToDots, isInDots, retype, travel } from "../core/words/field.helper.ts";
import { useAnnounceStore } from "../state/announce.state.ts";
import { useWordsStore } from "../state/words.state.ts";



/**
 * @description
 * The words that are selected in the field of a text, for the row of dots beside it
 */
export interface ISelectedWords {

  /**
   * @description
   * What the row shows, or null while there is nothing to color
   */
  readonly colors: TNullable<IWordColors>;

  /**
   * @description
   * What is said under it, or null for nothing
   */
  readonly note: TNullable<string>;

  /**
   * @description
   * The ref of what the row is in
   */
  readonly rowRef: RefObject<TNullable<HTMLDivElement>>;

  /**
   * @description
   * Give the words the color of a dot
   *
   * @param dot - The dot
   */
  readonly pick: (dot: TWordColor) => void;

  /**
   * @description
   * Give the keys back to the field, with the words selected as they are
   */
  readonly leave: () => void;

  /**
   * @description
   * Take back what was done last in the field, or do it again
   *
   * @param isRedo - Whether it is done again
   */
  readonly travel: (isRedo: boolean) => void;
}

/**
 * @description
 * What is selected in the field
 */
interface IWords {

  /**
   * @description
   * What the field holds
   */
  readonly text: string;

  /**
   * @description
   * Where what is selected starts
   */
  readonly start: number;

  /**
   * @description
   * Where it ends
   */
  readonly end: number;

  /**
   * @description
   * Why the dot that was pressed last did nothing, or null where it did
   */
  readonly problem: TNullable<string>;
}

/**
 * @description
 * What the command menu is in, which has the focus for a moment and gives it back
 */
const MENU = "[data-command-menu]";

/**
 * @description
 * Follow which words are selected in the field of a text, and give them colors. What a pointer selects is taken once it is let go of.
 * They are selected for as long as the field or the row beside it has the focus, and while the command menu is open over the two.
 *
 * @param fieldRef - The ref of the field
 * @param textdraw - The TextDraw it holds the text of, or null where the words of the field are given no color
 * @returns The words
 */
export function useSelectedWords(fieldRef: RefObject<TNullable<HTMLTextAreaElement>>, textdraw: TNullable<ITextDraw>): ISelectedWords {
  const rowRef = useRef<HTMLDivElement>(null);
  const [words, setWords] = useState<TNullable<IWords>>(null);
  const isColored = textdraw !== null;

  // What is typed over the words is there before the browser tells that nothing is selected anymore.
  const colors = useMemo(() => textdraw !== null && words !== null && words.text === textdraw.text ? readWordColors(textdraw, [words.start, words.end]) : null, [textdraw, words]);
  const hasDots = colors !== null;

  const follow = useCallback((): void => {
    const field = fieldRef.current;
    const active = document.activeElement;
    const isOnDot = isInDots(active) && rowRef.current?.contains(active) === true;
    const isHere = active === field || isOnDot || active?.closest(MENU) != null;

    // The row goes with the words, and the keys go back to the text before that.
    if (isOnDot && field !== null && field.selectionStart === field.selectionEnd) {
      field.focus({ preventScroll: true });
    }

    setWords((known) => {
      if (field === null || !isHere || field.selectionStart === field.selectionEnd) {
        return null;
      }

      const { selectionEnd: end, selectionStart: start, value: text } = field;

      return known !== null && known.text === text && known.start === start && known.end === end ? known : { text, start, end, problem: null };
    });
  }, [fieldRef]);

  useEffect(() => {
    const field = fieldRef.current;
    const listening = new AbortController();
    const { signal } = listening;
    let isPressed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (field === null || !isColored) {
      return;
    }

    const onChange = (): void => {
      if (!isPressed && document.activeElement === field) {
        follow();
      }
    };

    // The focus is where it goes only once this is over, and the text is what an undo made of it.
    const followSoon = (): void => {
      clearTimeout(timer);
      timer = setTimeout(() => !isPressed && follow());
    };

    const release = (): void => {
      if (isPressed) {
        isPressed = false;
        followSoon();
      }
    };

    field.addEventListener("pointerdown", () => {
      isPressed = true;
    }, { signal });
    window.addEventListener("pointerup", release, { signal, capture: true });
    window.addEventListener("pointercancel", release, { signal, capture: true });
    // A browser tells of it on the field or on the page.
    field.addEventListener("selectionchange", onChange, { signal });
    document.addEventListener("selectionchange", onChange, { signal });
    field.addEventListener("input", followSoon, { signal });
    document.addEventListener("focusin", followSoon, { signal });
    document.addEventListener("focusout", followSoon, { signal });

    return () => {
      listening.abort();
      clearTimeout(timer);
    };
  }, [fieldRef, follow, isColored]);

  useEffect(() => {
    const goTo = (): void => goToDots(rowRef.current);

    if (!hasDots) {
      return;
    }

    useWordsStore.getState().offer(goTo);

    return () => useWordsStore.getState().retract(goTo);
  }, [hasDots]);

  const pick = (dot: TWordColor): void => {
    const field = fieldRef.current;

    if (field === null || textdraw === null || words === null) {
      return;
    }

    const { end, said, start, text } = giveWordColor(textdraw, [words.start, words.end], dot);

    if (text !== null) {
      retype(field, text, start, end);
    }

    setWords(text === null ? { ...words, problem: said } : { text, start, end, problem: null });

    // With the keys on the dot that is on from now on, it is said there. One that was on already has nothing else to say.
    if (text === null || document.activeElement === field || colors?.on === dot) {
      useAnnounceStore.getState().say(said);
    }
  };

  return {
    colors,
    note: words?.problem ?? colors?.note ?? null,
    rowRef,
    pick,
    leave: () => fieldRef.current?.focus({ preventScroll: true }),
    travel: (isRedo) => {
      if (fieldRef.current !== null) {
        travel(fieldRef.current, isRedo);
        // The row would go for a moment otherwise, and the keys with it: the next one is for the dot, and would be typed over the words.
        follow();
      }
    },
  };
}
